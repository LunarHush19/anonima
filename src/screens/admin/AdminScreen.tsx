import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator,
  Dimensions
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { supabase } from '../../lib/supabase';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

export const AdminScreen = () => {
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const [metrics, setStats] = useState({
    totalUsers: 0,
    postsToday: 0,
    openReports: 0,
    totalPosts: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [users, postsToday, reports, totalPosts] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact' }),
        supabase.from('posts').select('id', { count: 'exact' }).gte('created_at', today.toISOString()),
        supabase.from('reports').select('id', { count: 'exact' }).eq('status', 'pending'),
        supabase.from('posts').select('id', { count: 'exact' })
      ]);

      setStats({
        totalUsers: users.count || 0,
        postsToday: postsToday.count || 0,
        openReports: reports.count || 0,
        totalPosts: totalPosts.count || 0
      });
    } catch (error) {
      console.error('Error fetching admin metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  const MetricCard = ({ title, value, icon, color }: any) => (
    <View style={[styles.metricCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.iconCircle, { backgroundColor: color + '20' }]}>
        <Feather name={icon} size={20} color={color} />
      </View>
      <Text style={[styles.metricValue, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.metricTitle, { color: colors.textMuted }]}>{title}</Text>
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Admin Panel</Text>
        <TouchableOpacity onPress={fetchMetrics}>
          <Feather name="refresh-cw" size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.metricsGrid}>
        <MetricCard title="Total Users" value={metrics.totalUsers} icon="users" color="#4ECDC4" />
        <MetricCard title="Posts Today" value={metrics.postsToday} icon="edit-3" color="#FF6B6B" />
        <MetricCard title="Open Reports" value={metrics.openReports} icon="flag" color="#FFE66D" />
        <MetricCard title="Total Posts" value={metrics.totalPosts} icon="grid" color="#1A535C" />
      </View>

      <View style={styles.sectionContainer}>
        <TouchableOpacity 
          onPress={() => navigation.navigate('ManageUsers')}
          style={[styles.sectionButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={styles.sectionLeft}>
            <Feather name="users" size={24} color={colors.primary} />
            <Text style={[styles.sectionText, { color: colors.text }]}>Manage Users</Text>
          </View>
          <Feather name="chevron-right" size={20} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={() => navigation.navigate('ReviewReports')}
          style={[styles.sectionButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={styles.sectionLeft}>
            <Feather name="alert-circle" size={24} color="#FF6B6B" />
            <Text style={[styles.sectionText, { color: colors.text }]}>Review Reports</Text>
          </View>
          {metrics.openReports > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{metrics.openReports}</Text>
            </View>
          )}
          <Feather name="chevron-right" size={20} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={() => navigation.navigate('AdminAnalytics')}
          style={[styles.sectionButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={styles.sectionLeft}>
            <Feather name="bar-chart-2" size={24} color="#4ECDC4" />
            <Text style={[styles.sectionText, { color: colors.text }]}>Analytics</Text>
          </View>
          <Feather name="chevron-right" size={20} color={colors.textMuted} />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
  },
  metricCard: {
    width: (width - 48) / 2,
    margin: 6,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  metricTitle: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionContainer: {
    padding: 18,
    marginTop: 12,
  },
  sectionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  sectionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 16,
  },
  badge: {
    backgroundColor: '#FF6B6B',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginRight: 10,
  },
  badgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
});
