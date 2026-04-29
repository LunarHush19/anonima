import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { supabase } from '../../lib/supabase';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { formatDistanceToNow } from 'date-fns';

export const ReportsScreen = () => {
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('reports')
        .select(`
          *,
          reporter:reporter_id(username),
          reported:reported_user_id(username)
        `)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReports(data || []);
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const renderReport = ({ item }: { item: any }) => (
    <TouchableOpacity 
      onPress={() => navigation.navigate('ReportDetail', { reportId: item.id })}
      style={[styles.reportRow, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <View style={styles.reportHeader}>
        <View style={[styles.typeBadge, { backgroundColor: colors.primary + '20' }]}>
          <Text style={[styles.typeText, { color: colors.primary }]}>{item.report_type.toUpperCase()}</Text>
        </View>
        <Text style={[styles.timeText, { color: colors.textMuted }]}>
          {formatDistanceToNow(new Date(item.created_at))} ago
        </Text>
      </View>
      
      <Text style={[styles.reasonText, { color: colors.text }]} numberOfLines={2}>
        {item.reason || 'No reason provided'}
      </Text>
      
      <View style={styles.footer}>
        <Text style={[styles.userText, { color: colors.textMuted }]}>
          By @{item.reporter?.username} • Against @{item.reported?.username}
        </Text>
        <Feather name="chevron-right" size={16} color={colors.textMuted} />
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={reports}
        keyExtractor={(item) => item.id}
        renderItem={renderReport}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={fetchReports} tintColor={colors.primary} />
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyState}>
              <Text style={{ color: colors.textMuted }}>No pending reports. Great job!</Text>
            </View>
          ) : <ActivityIndicator style={{ marginTop: 20 }} color={colors.primary} />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: {
    padding: 16,
  },
  reportRow: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  timeText: {
    fontSize: 11,
  },
  reasonText: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    marginBottom: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userText: {
    fontSize: 12,
  },
  emptyState: {
    marginTop: 60,
    alignItems: 'center',
  },
});
