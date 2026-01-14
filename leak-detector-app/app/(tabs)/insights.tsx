import { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Pressable, Alert } from "react-native";
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { aiAPI, analyticsAPI, transactionsAPI } from "../../utils/apiClient";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Colors, Gradients, Typography, Spacing, BorderRadius, Shadows } from "../../constants/Theme";

export default function InsightsScreen() {
  const [loading, setLoading] = useState(false);
  const [insights, setInsights] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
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
    }
  };

  const generateInsights = async () => {
    setLoading(true);
    try {
      const toDate = new Date().toISOString().split('T')[0];
      const fromDate = new Date(Date.now() - 86400000 * 90).toISOString().split('T')[0];

      const [insightsRes, summaryRes, transactionsRes] = await Promise.all([
        aiAPI.generateInsights(fromDate, toDate),
        analyticsAPI.getSummary(fromDate, toDate),
        transactionsAPI.getAll()
      ]);

      setInsights(insightsRes.data);

      // Calculate advanced analytics
      const txns = transactionsRes.data.transactions || [];
      const categoryTotals: { [key: string]: number } = {};
      const merchantTotals: { [key: string]: number } = {};

      txns.forEach((t: any) => {
        categoryTotals[t.category] = (categoryTotals[t.category] || 0) + parseFloat(t.amount);
        merchantTotals[t.merchant_name] = (merchantTotals[t.merchant_name] || 0) + parseFloat(t.amount);
      });

      const topCategories = Object.entries(categoryTotals)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5);

      const topMerchants = Object.entries(merchantTotals)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5);

      const totalSpent = summaryRes.data.total_spent;
      const dailyAverage = totalSpent / 90;
      const projectedMonthly = dailyAverage * 30;

      setAnalytics({
        topCategories,
        topMerchants,
        dailyAverage,
        projectedMonthly,
        transactionCount: txns.length
      });
    } catch (error: any) {
      console.error('Insights error:', error);
      Alert.alert("Error", error.response?.data?.detail || "Failed to generate insights");
    } finally {
      setLoading(false);
    }
  };

  if (isAuthenticated === null) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="bulb-outline" size={28} color={Colors.primary} />
          <Text style={styles.title}>AI Insights</Text>
        </View>
        <Text style={styles.subtitle}>
          Personalized financial recommendations
        </Text>
      </View>

      {/* Run Analysis Button */}
      <Pressable
        style={({ pressed }) => [
          styles.analyzeButton,
          loading && styles.buttonDisabled,
          pressed && !loading && styles.buttonPressed
        ]}
        onPress={generateInsights}
        disabled={loading}
      >
        <LinearGradient
          colors={loading ? [Colors.textLight, Colors.textSecondary] : Gradients.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.buttonGradient}
        >
          {loading ? (
            <>
              <ActivityIndicator color={Colors.surface} size="small" style={{ marginRight: 8 }} />
              <Text style={styles.buttonText}>Analyzing...</Text>
            </>
          ) : (
            <>
              <Ionicons name="analytics-outline" size={20} color={Colors.surface} style={{ marginRight: 8 }} />
              <Text style={styles.buttonText}>Run Analysis</Text>
            </>
          )}
        </LinearGradient>
      </Pressable>

      {/* Analytics Cards */}
      {analytics && (
        <>
          {/* Spending Overview */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Spending Overview</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <Ionicons name="calendar-outline" size={24} color={Colors.primary} style={{ marginBottom: 8 }} />
                <Text style={styles.statValue}>₹{analytics.dailyAverage.toFixed(0)}</Text>
                <Text style={styles.statLabel}>Daily Average</Text>
              </View>
              <View style={styles.statCard}>
                <Ionicons name="trending-up-outline" size={24} color={Colors.warning} style={{ marginBottom: 8 }} />
                <Text style={styles.statValue}>₹{analytics.projectedMonthly.toFixed(0)}</Text>
                <Text style={styles.statLabel}>Projected/Month</Text>
              </View>
            </View>
          </View>

          {/* Top Categories */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Top Categories</Text>
              <Ionicons name="pie-chart-outline" size={20} color={Colors.textSecondary} />
            </View>
            {analytics.topCategories.map(([category, amount]: [string, number], index: number) => (
              <View key={index} style={styles.categoryItem}>
                <View style={styles.categoryBar}>
                  <View
                    style={[
                      styles.categoryBarFill,
                      { width: `${(amount / analytics.topCategories[0][1]) * 100}%` }
                    ]}
                  />
                </View>
                <View style={styles.categoryInfo}>
                  <Text style={styles.categoryName}>{category}</Text>
                  <Text style={styles.categoryAmount}>₹{amount.toFixed(0)}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Top Merchants */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Top Merchants</Text>
              <Ionicons name="storefront-outline" size={20} color={Colors.textSecondary} />
            </View>
            {analytics.topMerchants.map(([merchant, amount]: [string, number], index: number) => (
              <View key={index} style={styles.merchantItem}>
                <Text style={styles.merchantRank}>#{index + 1}</Text>
                <View style={styles.merchantDetails}>
                  <Text style={styles.merchantName} numberOfLines={1}>{merchant}</Text>
                  <Text style={styles.merchantAmount}>₹{amount.toFixed(0)}</Text>
                </View>
              </View>
            ))}
          </View>
        </>
      )}

      {/* AI Recommendations */}
      {insights && insights.recommendations && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>AI Recommendations</Text>
            <Ionicons name="sparkles" size={20} color={Colors.primary} />
          </View>

          {/* AI Summary */}
          {insights.summary && (
            <View style={styles.summaryCard}>
              <Text style={styles.summaryText}>{insights.summary}</Text>
            </View>
          )}

          {/* Recommendations List */}
          {insights.recommendations.map((rec: any, index: number) => {
            const recText = typeof rec === 'string' ? rec : rec.suggestion || rec.action || JSON.stringify(rec);
            return (
              <View key={index} style={styles.recommendationCard}>
                <View style={styles.recIcon}>
                  <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
                </View>
                <Text style={styles.recText}>{recText}</Text>
              </View>
            );
          })}
        </View>
      )}

      {/* Empty State */}
      {!insights && !loading && (
        <View style={styles.emptyState}>
          <Ionicons name="analytics-outline" size={64} color={Colors.textLight} style={{ marginBottom: Spacing.md }} />
          <Text style={styles.emptyTitle}>No Analysis Yet</Text>
          <Text style={styles.emptyText}>
            Tap "Run Analysis" to get personalized insights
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
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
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
  analyzeButton: {
    marginBottom: Spacing.lg,
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
    ...Shadows.sm,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonPressed: {
    opacity: 0.9,
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
  },
  buttonText: {
    ...Typography.bodyBold,
    color: Colors.surface,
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
  statsGrid: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    ...Shadows.sm,
  },
  statValue: {
    ...Typography.h3,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  statLabel: {
    ...Typography.small,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  categoryItem: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    ...Shadows.sm,
  },
  categoryBar: {
    height: 8,
    backgroundColor: Colors.border,
    borderRadius: 4,
    marginBottom: Spacing.sm,
    overflow: 'hidden',
  },
  categoryBarFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 4,
  },
  categoryInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryName: {
    ...Typography.bodyBold,
    color: Colors.text,
  },
  categoryAmount: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  merchantItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    ...Shadows.sm,
  },
  merchantRank: {
    ...Typography.h4,
    color: Colors.primary,
    width: 40,
  },
  merchantDetails: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  merchantName: {
    ...Typography.bodyBold,
    color: Colors.text,
    flex: 1,
    marginRight: Spacing.sm,
  },
  merchantAmount: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  summaryCard: {
    backgroundColor: `${Colors.primary}10`,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  summaryText: {
    ...Typography.body,
    color: Colors.text,
    lineHeight: 22,
  },
  recommendationCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    ...Shadows.sm,
  },
  recIcon: {
    marginRight: Spacing.sm,
  },
  recText: {
    ...Typography.body,
    color: Colors.text,
    flex: 1,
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
