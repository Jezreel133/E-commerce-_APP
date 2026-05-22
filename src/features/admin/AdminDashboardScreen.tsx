import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, SafeAreaView, ActivityIndicator, FlatList } from 'react-native';
import { supabase } from '../../core/supabase';
import { AppColors, AppTypography, AppStyles } from '../../core/theme';
import { useAuth } from '../auth/AuthContext';
import { showAlert } from '../../core/utils/alert';

interface AdminDashboardScreenProps {
  onNavigateToInventory: () => void;
  onNavigateToAddProduct: () => void;
  onNavigateToProfile: () => void;
}

interface Metric {
  title: string;
  value: number | string;
  emoji: string;
}

interface AdminLog {
  id: string;
  created_at: string;
  action: string;
  details: any;
  profiles: {
    username: string;
  } | null;
}

export const AdminDashboardScreen: React.FC<AdminDashboardScreenProps> = ({
  onNavigateToInventory,
  onNavigateToAddProduct,
  onNavigateToProfile,
}) => {
  const { logout, user } = useAuth();
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      // 1. Fetch total items count
      const { count: totalItems, error: itemsErr } = await supabase
        .from('furniture_items')
        .select('*', { count: 'exact', head: true });

      if (itemsErr) throw itemsErr;

      // 2. Fetch invisible items count
      const { count: inactiveItems, error: inactiveErr } = await supabase
        .from('furniture_items')
        .select('*', { count: 'exact', head: true })
        .eq('is_visible', false);

      if (inactiveErr) throw inactiveErr;

      // 3. Fetch categories count
      const { count: categoryCount, error: catErr } = await supabase
        .from('categories')
        .select('*', { count: 'exact', head: true });

      if (catErr) throw catErr;

      // 4. Fetch admin logs count
      const { count: logCount, error: logErr } = await supabase
        .from('admin_logs')
        .select('*', { count: 'exact', head: true });

      if (logErr) throw logErr;

      setMetrics([
        { title: 'Total Catalog Items', value: totalItems || 0, emoji: '🛋️' },
        { title: 'Hidden Products', value: inactiveItems || 0, emoji: '👁️‍🗨️' },
        { title: 'Item Categories', value: categoryCount || 0, emoji: '🏷️' },
        { title: 'Admin Database Logs', value: logCount || 0, emoji: '📜' },
      ]);

      // 5. Fetch recent logs joined with profile usernames
      const { data: logsData, error: fetchLogsErr } = await supabase
        .from('admin_logs')
        .select(`
          id,
          created_at,
          action,
          details,
          profiles (
            username
          )
        `)
        .order('created_at', { ascending: false })
        .limit(10);

      if (fetchLogsErr) throw fetchLogsErr;
      setLogs((logsData as any) || []);
    } catch (err: any) {
      console.error('Error fetching dashboard metrics:', err);
      showAlert('Dashboard Error', 'Could not load administrative analytics.');
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={AppColors.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.panelTag}>MANAGEMENT CONSOLE</Text>
          <Text style={styles.headerTitle}>COZI ADMIN DASHBOARD</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Navigation Sidebar Panel Shortcuts */}
        <View style={styles.navRow}>
          <TouchableOpacity style={styles.navBtn} onPress={onNavigateToInventory}>
            <Text style={styles.navBtnEmoji}>📦</Text>
            <Text style={styles.navBtnText}>Manage Inventory</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.navBtn} onPress={onNavigateToAddProduct}>
            <Text style={styles.navBtnEmoji}>➕</Text>
            <Text style={styles.navBtnText}>Add Furniture</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.navBtn} onPress={onNavigateToProfile}>
            <Text style={styles.navBtnEmoji}>👤</Text>
            <Text style={styles.navBtnText}>Admin Profile</Text>
          </TouchableOpacity>
        </View>

        {/* Analytics Grid */}
        <Text style={styles.sectionHeader}>Metric Tiles</Text>
        <View style={styles.metricsGrid}>
          {metrics.map((m, idx) => (
            <View key={idx} style={styles.metricCard}>
              <View style={styles.metricHeader}>
                <Text style={styles.metricEmoji}>{m.emoji}</Text>
                <Text style={styles.metricTitle} numberOfLines={1}>{m.title}</Text>
              </View>
              <Text style={styles.metricValue}>{m.value}</Text>
            </View>
          ))}
        </View>

        {/* Recent Admin Action Logs Table */}
        <View style={styles.logsSection}>
          <View style={styles.logsHeaderRow}>
            <Text style={styles.sectionHeader}>Activity Log</Text>
            <TouchableOpacity onPress={fetchDashboardData}>
              <Text style={styles.refreshText}>🔄 Refresh</Text>
            </TouchableOpacity>
          </View>

          {logs.length === 0 ? (
            <View style={styles.noLogsCard}>
              <Text style={styles.noLogsText}>No database activities logged yet.</Text>
            </View>
          ) : (
            <View style={styles.tableCard}>
              {/* Table Headers */}
              <View style={[styles.tableRow, styles.tableHeaderRow]}>
                <Text style={[styles.colText, styles.colAdmin, styles.bold]}>Admin</Text>
                <Text style={[styles.colText, styles.colAction, styles.bold]}>Action</Text>
                <Text style={[styles.colText, styles.colDate, styles.bold]}>Date</Text>
              </View>
              
              {/* Table Rows */}
              {logs.map((log) => (
                <View key={log.id} style={styles.tableRow}>
                  <Text style={[styles.colText, styles.colAdmin]} numberOfLines={1}>
                    {log.profiles?.username || 'System'}
                  </Text>
                  
                  <View style={styles.colAction}>
                    <Text style={styles.actionText} numberOfLines={1}>{log.action}</Text>
                    {log.details && log.details.name && (
                      <Text style={styles.detailsText} numberOfLines={1}>
                        {log.details.name}
                      </Text>
                    )}
                  </View>

                  <Text style={[styles.colText, styles.colDate]}>
                    {formatDate(log.created_at)}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.bgDark,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderColor: AppColors.borderDark,
    backgroundColor: AppColors.cardDark,
  },
  panelTag: {
    fontSize: 9,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.primary,
    letterSpacing: 2,
  },
  headerTitle: {
    fontSize: AppTypography.sizes.lg,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.textDark,
    marginTop: 2,
  },
  logoutBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#3A1519',
    borderWidth: 1,
    borderColor: AppColors.primary,
  },
  logoutText: {
    color: '#FF6E75',
    fontWeight: AppTypography.weights.bold,
    fontSize: AppTypography.sizes.sm,
  },
  scrollContainer: {
    padding: 24,
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  navBtn: {
    flex: 0.31,
    backgroundColor: AppColors.cardDark,
    borderWidth: 1,
    borderColor: AppColors.borderDark,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    ...AppStyles.shadow,
  },
  navBtnEmoji: {
    fontSize: 24,
    marginBottom: 8,
  },
  navBtnText: {
    color: AppColors.textDark,
    fontWeight: AppTypography.weights.bold,
    fontSize: AppTypography.sizes.sm,
  },
  sectionHeader: {
    fontSize: AppTypography.sizes.sm,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.textDarkSecondary,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  metricCard: {
    width: '48%',
    backgroundColor: AppColors.cardDark,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: AppColors.borderDark,
    ...AppStyles.shadow,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  metricEmoji: {
    fontSize: 18,
    marginRight: 6,
  },
  metricTitle: {
    fontSize: 11,
    color: AppColors.textDarkSecondary,
    fontWeight: AppTypography.weights.semibold,
    flex: 1,
  },
  metricValue: {
    fontSize: 28,
    fontWeight: AppTypography.weights.bold,
    color: AppColors.textDark,
  },
  logsSection: {
    marginBottom: 20,
  },
  logsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  refreshText: {
    color: AppColors.primary,
    fontSize: AppTypography.sizes.sm,
    fontWeight: AppTypography.weights.semibold,
  },
  noLogsCard: {
    backgroundColor: AppColors.cardDark,
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: AppColors.borderDark,
  },
  noLogsText: {
    color: AppColors.textDarkSecondary,
    fontSize: AppTypography.sizes.sm,
  },
  tableCard: {
    backgroundColor: AppColors.cardDark,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AppColors.borderDark,
    overflow: 'hidden',
    ...AppStyles.shadow,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderColor: AppColors.borderDark,
    alignItems: 'center',
  },
  tableHeaderRow: {
    backgroundColor: '#252528',
    borderBottomWidth: 1,
    borderColor: AppColors.borderDark,
  },
  colText: {
    color: AppColors.textDark,
    fontSize: 12,
  },
  bold: {
    fontWeight: AppTypography.weights.bold,
  },
  colAdmin: {
    width: '25%',
  },
  colAction: {
    width: '45%',
    paddingRight: 8,
  },
  colDate: {
    width: '30%',
    textAlign: 'right',
  },
  actionText: {
    color: AppColors.textDark,
    fontSize: 12,
    fontWeight: AppTypography.weights.semibold,
  },
  detailsText: {
    color: AppColors.textDarkSecondary,
    fontSize: 10,
    marginTop: 2,
  },
});
