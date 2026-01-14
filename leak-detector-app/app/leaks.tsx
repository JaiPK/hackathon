import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl, Pressable } from "react-native";
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { analyticsAPI } from "../utils/apiClient";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Colors, Gradients, Typography, Spacing, BorderRadius, Shadows } from "../constants/Theme";

interface Leak {
  type: string;
  merchant?: string;
  category: string;
  frequency?: number;
  monthly_cost?: number;
  total_cost: number;
  description: string;
}

export default function LeaksScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [leaks, setLeaks] = useState<Leak[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const router = useRouter();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = await AsyncStorage.getItem("auth_token");
    if (!token) {
      router.replace("/login");
    } else {
      setIsAuthenticated(true);
      loadLeaks();
    }
  };

  const loadLeaks = async () => {
    try {
      const toDate = new Date().toISOString().split('T')[0];
      const fromDate = new Date(Date.now() - 86400000 * 90).toISOString().split('T')[0];

      const res = await analyticsAPI.detectLeaks(fromDate, toDate);
      console.log('Leaks detected:', res.data);
      setLeaks(res.data.leaks);
    } catch (error) {
      console.error("Failed to load leaks", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadLeaks();
  };

  if (isAuthenticated === null || (loading && !refreshing)) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Finding leaks...</Text>
      </View>
    );
  }

  const subscriptionLeaks = leaks.filter(l => l.type === "subscription");
  const smallRecurring = leaks.filter(l => l.type === "small_recurring");
  const microLeaks = leaks.filter(l => l.type === "micro_leak");
  const categoryLeaks = leaks.filter(l => l.type === "category_spike");
  const totalLeak = leaks.reduce((sum, leak) => sum + leak.total_cost, 0);

  const getLeakIcon = (type: string) => {
    switch (type) {
      case 'subscription': return 'repeat';
      case 'small_recurring': return 'repeat-outline';
      case 'micro_leak': return 'water-outline';
      case 'category_spike': return 'trending-up';
      default: return 'alert-circle-outline';
    }
  };

  const getLeakColor = (type: string) => {
    switch (type) {
      case 'subscription': return Colors.danger;
      case 'small_recurring': return Colors.warning;
      case 'micro_leak': return Colors.secondary;
      case 'category_spike': return Colors.primary;
      default: return Colors.textSecondary;
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="water" size={28} color={Colors.danger} />
          <Text style={styles.title}>All Leaks</Text>
        </View>
        <Text style={styles.subtitle}>Detected financial waste</Text>
      </View>

      {/* Summary Card */}
      <LinearGradient
        colors={[Colors.danger, '#dc2626']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.summaryCard}
      >
        <View style={styles.summaryContent}>
          <Text style={styles.summaryLabel}>Total Waste Detected</Text>
          <Text style={styles.summaryAmount}>₹{totalLeak.toFixed(0)}</Text>
          <Text style={styles.summaryCount}>
            {leaks.length} leak{leaks.length !== 1 ? 's' : ''} found
          </Text>
        </View>
      </LinearGradient>

      {leaks.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="checkmark-circle-outline" size={64} color={Colors.success} style={{ marginBottom: Spacing.md }} />
          <Text style={styles.emptyTitle}>No Leaks Found!</Text>
          <Text style={styles.emptyText}>
            Your spending looks good. Keep it up!
          </Text>
        </View>
      ) : (
        <>
          {/* Subscriptions */}
          {subscriptionLeaks.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="repeat" size={20} color={Colors.danger} />
                  <Text style={styles.sectionTitle}>Subscriptions</Text>
                </View>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{subscriptionLeaks.length}</Text>
                </View>
              </View>

              {subscriptionLeaks.map((leak, index) => (
                <View key={index} style={styles.leakCard}>
                  <View style={[styles.leakIconContainer, { backgroundColor: `${Colors.danger}15` }]}>
                    <Ionicons name={getLeakIcon(leak.type)} size={24} color={getLeakColor(leak.type)} />
                  </View>
                  <View style={styles.leakContent}>
                    <Text style={styles.leakMerchant}>{leak.merchant}</Text>
                    <Text style={styles.leakDescription} numberOfLines={2}>{leak.description}</Text>
                    {leak.monthly_cost && (
                      <Text style={styles.leakMonthly}>₹{leak.monthly_cost.toFixed(0)}/month</Text>
                    )}
                  </View>
                  <Text style={[styles.leakAmount, { color: Colors.danger }]}>
                    ₹{leak.total_cost.toFixed(0)}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {/* Small Recurring */}
          {smallRecurring.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="repeat-outline" size={20} color={Colors.warning} />
                  <Text style={styles.sectionTitle}>Small Recurring</Text>
                </View>
                <View style={[styles.badge, { backgroundColor: `${Colors.warning}15` }]}>
                  <Text style={[styles.badgeText, { color: Colors.warning }]}>{smallRecurring.length}</Text>
                </View>
              </View>

              {smallRecurring.map((leak, index) => (
                <View key={index} style={styles.leakCard}>
                  <View style={[styles.leakIconContainer, { backgroundColor: `${Colors.warning}15` }]}>
                    <Ionicons name={getLeakIcon(leak.type)} size={24} color={getLeakColor(leak.type)} />
                  </View>
                  <View style={styles.leakContent}>
                    <Text style={styles.leakMerchant}>{leak.merchant}</Text>
                    <Text style={styles.leakDescription} numberOfLines={2}>{leak.description}</Text>
                  </View>
                  <Text style={[styles.leakAmount, { color: Colors.warning }]}>
                    ₹{leak.total_cost.toFixed(0)}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {/* Micro Leaks */}
          {microLeaks.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="water-outline" size={20} color={Colors.secondary} />
                  <Text style={styles.sectionTitle}>Micro-Leaks (₹1-50)</Text>
                </View>
                <View style={[styles.badge, { backgroundColor: `${Colors.secondary}15` }]}>
                  <Text style={[styles.badgeText, { color: Colors.secondary }]}>{microLeaks.length}</Text>
                </View>
              </View>

              {microLeaks.map((leak, index) => (
                <View key={index} style={styles.leakCard}>
                  <View style={[styles.leakIconContainer, { backgroundColor: `${Colors.secondary}15` }]}>
                    <Ionicons name={getLeakIcon(leak.type)} size={24} color={getLeakColor(leak.type)} />
                  </View>
                  <View style={styles.leakContent}>
                    <Text style={styles.leakMerchant}>{leak.merchant || leak.category}</Text>
                    <Text style={styles.leakDescription} numberOfLines={2}>{leak.description}</Text>
                  </View>
                  <Text style={[styles.leakAmount, { color: Colors.secondary }]}>
                    ₹{leak.total_cost.toFixed(0)}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {/* Category Spikes */}
          {categoryLeaks.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="trending-up" size={20} color={Colors.primary} />
                  <Text style={styles.sectionTitle}>Spending Spikes</Text>
                </View>
                <View style={[styles.badge, { backgroundColor: `${Colors.primary}15` }]}>
                  <Text style={[styles.badgeText, { color: Colors.primary }]}>{categoryLeaks.length}</Text>
                </View>
              </View>

              {categoryLeaks.map((leak, index) => (
                <View key={index} style={styles.leakCard}>
                  <View style={[styles.leakIconContainer, { backgroundColor: `${Colors.primary}15` }]}>
                    <Ionicons name={getLeakIcon(leak.type)} size={24} color={getLeakColor(leak.type)} />
                  </View>
                  <View style={styles.leakContent}>
                    <Text style={styles.leakMerchant}>{leak.category}</Text>
                    <Text style={styles.leakDescription} numberOfLines={2}>{leak.description}</Text>
                  </View>
                  <Text style={[styles.leakAmount, { color: Colors.primary }]}>
                    ₹{leak.total_cost.toFixed(0)}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </>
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
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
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
  title: {
    ...Typography.h2,
    color: Colors.text,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  summaryCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    ...Shadows.md,
  },
  summaryContent: {
    alignItems: 'center',
  },
  summaryLabel: {
    ...Typography.small,
    color: Colors.surface,
    opacity: 0.9,
    marginBottom: Spacing.xs,
  },
  summaryAmount: {
    ...Typography.h1,
    color: Colors.surface,
    marginBottom: Spacing.xs,
  },
  summaryCount: {
    ...Typography.body,
    color: Colors.surface,
    opacity: 0.9,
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
  badge: {
    backgroundColor: `${Colors.danger}15`,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },
  badgeText: {
    ...Typography.small,
    color: Colors.danger,
    fontWeight: '600',
  },
  leakCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    ...Shadows.sm,
  },
  leakIconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  leakContent: {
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
    marginBottom: 4,
  },
  leakMonthly: {
    ...Typography.caption,
    color: Colors.primary,
    fontWeight: '600',
  },
  leakAmount: {
    ...Typography.h4,
    marginLeft: Spacing.sm,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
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
