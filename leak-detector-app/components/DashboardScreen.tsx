import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl, Pressable, Alert } from "react-native";
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { analyticsAPI, transactionsAPI } from "../utils/apiClient";
import { smsService } from "../utils/smsService";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Colors, Gradients, Typography, Spacing, BorderRadius, Shadows } from "../constants/Theme";

interface Leak {
  type: string;
  merchant?: string;
  category: string;
  monthly_cost?: number;
  total_cost: number;
  description: string;
}

export default function DashboardScreen() {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [summary, setSummary] = useState<any>(null);
  const [leaks, setLeaks] = useState<Leak[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const router = useRouter();

  useEffect(() => {
    checkLoginStatus();
    loadData();
  }, []);

  const checkLoginStatus = async () => {
    const token = await AsyncStorage.getItem("auth_token");
    setIsLoggedIn(!!token);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const toDate = new Date().toISOString().split('T')[0];
      const fromDate = new Date(Date.now() - 86400000 * 90).toISOString().split('T')[0];

      const [summaryRes, leaksRes] = await Promise.all([
        analyticsAPI.getSummary(fromDate, toDate).catch(err => {
          console.error('Summary API error:', err);
          return { data: null };
        }),
        analyticsAPI.detectLeaks(fromDate, toDate).catch(err => {
          console.error('Leaks API error:', err);
          return { data: { leaks: [] } };
        }),
      ]);

      setSummary(summaryRes.data);
      setLeaks(leaksRes.data?.leaks || []);
    } catch (error) {
      console.error("Failed to load data", error);
      // Set empty states so UI doesn't stay in loading
      setSummary(null);
      setLeaks([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleSyncSMS = async () => {
    setSyncing(true);
    try {
      const hasPerm = await smsService.requestPermissions();
      if (!hasPerm) {
        Alert.alert("Permission Denied", "Please grant SMS permission to sync transactions.");
        return;
      }

      const messages = await smsService.getAllSMS();
      if (messages.length === 0) {
        Alert.alert("No SMS Found", "No transaction messages found in your inbox.");
        return;
      }

      const transactions = smsService.parseSMS(messages);
      if (transactions.length > 0) {
        await transactionsAPI.sync(transactions);
        Alert.alert("Success!", `Synced ${transactions.length} transactions`);
        loadData();
      } else {
        Alert.alert("No Transactions", `Scanned ${messages.length} SMS but found no transactions.`);
      }
    } catch (error: any) {
      console.error("Sync error:", error);
      Alert.alert("Sync Failed", error.message || "Could not sync transactions");
    } finally {
      setSyncing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const leakTotal = leaks.reduce((sum, leak) => sum + leak.total_cost, 0);
  const leakPercentage = summary ? (leakTotal / summary.total_spent * 100).toFixed(1) : 0;
  const topLeaks = leaks.slice(0, 3);

  if (loading && !summary) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="hand-left-outline" size={24} color={Colors.primary} />
          <Text style={styles.greeting}>Hello</Text>
        </View>
        <Text style={styles.subtitle}>Track your spending leaks</Text>
      </View>

      {/* Sync Button */}
      <Pressable
        style={({ pressed }) => [
          styles.syncButton,
          syncing && styles.syncButtonDisabled,
          pressed && !syncing && styles.syncButtonPressed
        ]}
        onPress={handleSyncSMS}
        disabled={syncing}
      >
        <LinearGradient
          colors={syncing ? [Colors.textLight, Colors.textSecondary] : Gradients.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.syncButtonGradient}
        >
          {syncing ? (
            <>
              <ActivityIndicator color={Colors.surface} size="small" style={{ marginRight: 8 }} />
              <Text style={styles.syncButtonText}>Scanning Inbox...</Text>
            </>
          ) : (
            <>
              <Ionicons name="phone-portrait-outline" size={20} color={Colors.surface} style={{ marginRight: 8 }} />
              <Text style={styles.syncButtonText}>Scan SMS & Sync</Text>
            </>
          )}
        </LinearGradient>
      </Pressable>

      {/* Stats Grid */}
      {summary && (
        <View style={styles.statsGrid}>
          {/* Total Spent */}
          <View style={[styles.statCard, { flex: 1 }]}>
            <Text style={styles.statLabel}>Total Spent</Text>
            <Text style={styles.statValue}>₹{summary.total_spent.toFixed(0)}</Text>
            <Text style={styles.statSubtext}>Last 90 days</Text>
          </View>

          {/* Leak Amount */}
          <View style={[styles.statCard, styles.leakCard, { flex: 1 }]}>
            <Text style={[styles.statLabel, { color: Colors.danger }]}>Leaks Detected</Text>
            <Text style={[styles.statValue, { color: Colors.danger }]}>₹{leakTotal.toFixed(0)}</Text>
            <Text style={[styles.statSubtext, { color: Colors.dangerLight }]}>{leakPercentage}% of spending</Text>
          </View>
        </View>
      )}

      {/* Top Leaks */}
      {topLeaks.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Top Leaks</Text>
            <Pressable onPress={() => router.push("/leaks")}>
              <Text style={styles.viewAll}>View All →</Text>
            </Pressable>
          </View>

          {topLeaks.map((leak, index) => (
            <View key={index} style={styles.leakItem}>
              <View style={[styles.leakIcon, leak.type === 'micro_leak' && styles.microLeakIcon]}>
                <Ionicons
                  name={leak.type === 'micro_leak' ? 'water-outline' : 'repeat-outline'}
                  size={24}
                  color={leak.type === 'micro_leak' ? Colors.warning : Colors.primary}
                />
              </View>
              <View style={styles.leakDetails}>
                <Text style={styles.leakMerchant}>{leak.merchant || leak.category}</Text>
                <Text style={styles.leakDescription} numberOfLines={1}>{leak.description}</Text>
              </View>
              <Text style={styles.leakAmount}>₹{leak.total_cost.toFixed(0)}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Empty State */}
      {!summary && !loading && (
        <View style={styles.emptyState}>
          <Ionicons name="bar-chart-outline" size={64} color={Colors.textLight} style={{ marginBottom: Spacing.md }} />
          <Text style={styles.emptyTitle}>No Data Yet</Text>
          <Text style={styles.emptyText}>
            Tap "Scan SMS & Sync" to analyze your spending
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: Colors.background,
    padding: Spacing.lg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  loadingText: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginTop: Spacing.md,
  },
  header: {
    marginBottom: Spacing.lg,
  },
  greeting: {
    ...Typography.h2,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  syncButton: {
    marginBottom: Spacing.lg,
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
    ...Shadows.sm,
  },
  syncButtonDisabled: {
    opacity: 0.7,
  },
  syncButtonPressed: {
    opacity: 0.9,
  },
  syncButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    gap: Spacing.xs,
  },
  syncButtonIcon: {
    fontSize: 20,
  },
  syncButtonText: {
    ...Typography.bodyBold,
    color: Colors.surface,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  statCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    ...Shadows.md,
  },
  leakCard: {
    backgroundColor: '#fef2f2',
    borderLeftWidth: 4,
    borderLeftColor: Colors.danger,
  },
  statLabel: {
    ...Typography.small,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  statValue: {
    ...Typography.h2,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  statSubtext: {
    ...Typography.caption,
    color: Colors.textLight,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    ...Typography.h4,
    color: Colors.text,
  },
  viewAll: {
    ...Typography.small,
    color: Colors.primary,
    fontWeight: '600',
  },
  leakItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    ...Shadows.sm,
  },
  leakIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    backgroundColor: `${Colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  microLeakIcon: {
    backgroundColor: `${Colors.warning}15`,
  },
  leakIconText: {
    fontSize: 24,
  },
  leakDetails: {
    flex: 1,
  },
  leakMerchant: {
    ...Typography.bodyBold,
    color: Colors.text,
    marginBottom: 2,
  },
  leakDescription: {
    ...Typography.small,
    color: Colors.textSecondary,
  },
  leakAmount: {
    ...Typography.h4,
    color: Colors.danger,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    ...Typography.h3,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  emptyText: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});