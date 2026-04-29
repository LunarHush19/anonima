import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator,
  Alert
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { supabase } from '../../lib/supabase';
import { Feather } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';

export const ReportDetailScreen = () => {
  const { colors } = useTheme();
  const route = useRoute<any>();
  const navigation = useNavigation();
  const { reportId } = route.params;

  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReport();
  }, [reportId]);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('reports')
        .select(`
          *,
          reporter:reporter_id(*),
          reported:reported_user_id(*)
        `)
        .eq('id', reportId)
        .single();

      if (error) throw error;
      setReport(data);
    } catch (error) {
      console.error('Error fetching report detail:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (action: 'dismiss' | 'warn' | 'delete_content' | 'ban') => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (action === 'dismiss') {
        await supabase.from('reports').update({ status: 'resolved' }).eq('id', reportId);
        await supabase.from('admin_logs').insert({
          admin_id: user.id,
          action: 'dismiss_report',
          target_user_id: report.reported_user_id,
          notes: `Dismissed report ${reportId}`
        });
      } else if (action === 'warn') {
        await supabase.from('notifications').insert({
          user_id: report.reported_user_id,
          type: 'warning',
          content: 'You have been warned regarding your recent content. Please follow community guidelines.'
        });
        await supabase.from('reports').update({ status: 'resolved' }).eq('id', reportId);
        await supabase.from('admin_logs').insert({
          admin_id: user.id,
          action: 'warn_user',
          target_user_id: report.reported_user_id,
          notes: `Warned user for report ${reportId}`
        });
      } else if (action === 'delete_content') {
        if (report.report_type === 'post') {
          await supabase.from('posts').update({ is_deleted: true }).eq('id', report.content_id);
        } else if (report.report_type === 'comment') {
          await supabase.from('comments').delete().eq('id', report.content_id);
        }
        await supabase.from('reports').update({ status: 'resolved' }).eq('id', reportId);
        await supabase.from('admin_logs').insert({
          admin_id: user.id,
          action: 'delete_content',
          target_user_id: report.reported_user_id,
          notes: `Deleted ${report.report_type} ${report.content_id}`
        });
      } else if (action === 'ban') {
        await supabase.from('profiles').update({ is_banned: true }).eq('id', report.reported_user_id);
        await supabase.from('reports').update({ status: 'resolved' }).eq('id', reportId);
        await supabase.from('admin_logs').insert({
          admin_id: user.id,
          action: 'ban_user',
          target_user_id: report.reported_user_id,
          notes: `Banned user after report ${reportId}`
        });
      }

      Alert.alert('Action Completed', 'The report has been processed and resolved.');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', 'Failed to process action');
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textMuted }]}>REPORTER</Text>
        <Text style={[styles.value, { color: colors.text }]}>@{report.reporter?.username}</Text>
        
        <Text style={[styles.label, { color: colors.textMuted, marginTop: 20 }]}>REPORTED USER</Text>
        <Text style={[styles.value, { color: colors.text }]}>@{report.reported?.username}</Text>
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border }]}>
        <Text style={[styles.label, { color: colors.textMuted }]}>REASON</Text>
        <Text style={[styles.reasonText, { color: colors.text }]}>{report.reason}</Text>
        
        <Text style={[styles.label, { color: colors.textMuted, marginTop: 20 }]}>CONTENT TYPE</Text>
        <Text style={[styles.value, { color: colors.text, textTransform: 'capitalize' }]}>{report.report_type}</Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textMuted }]}>REPORTED CONTENT CONTEXT</Text>
        <View style={[styles.contextBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
          {report.report_type === 'post' || report.report_type === 'comment' ? (
            <Text style={[styles.contextText, { color: colors.text }]}>
              {report.full_context?.content || 'Content not found in context'}
            </Text>
          ) : (
            <Text style={[styles.contextText, { color: colors.text }]}>
              Message Context: {JSON.stringify(report.full_context?.messages?.length || 0)} messages reported.
            </Text>
          )}
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity onPress={() => handleAction('dismiss')} style={[styles.actionBtn, { borderColor: colors.border }]}>
          <Feather name="check-circle" size={18} color={colors.success} />
          <Text style={[styles.actionText, { color: colors.text }]}>Dismiss Report</Text>
        </TouchableOpacity>
        
        <TouchableOpacity onPress={() => handleAction('warn')} style={[styles.actionBtn, { borderColor: colors.border }]}>
          <Feather name="alert-triangle" size={18} color="#FFE66D" />
          <Text style={[styles.actionText, { color: colors.text }]}>Warn User</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => handleAction('delete_content')} style={[styles.actionBtn, { borderColor: colors.border }]}>
          <Feather name="trash-2" size={18} color={colors.danger} />
          <Text style={[styles.actionText, { color: colors.text }]}>Delete Content</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => handleAction('ban')} style={[styles.actionBtn, { borderColor: colors.border }]}>
          <Feather name="slash" size={18} color={colors.danger} />
          <Text style={[styles.actionText, { color: colors.text }]}>Ban User Permanently</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  section: {
    padding: 24,
  },
  label: {
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 8,
  },
  value: {
    fontSize: 18,
    fontWeight: '600',
  },
  reasonText: {
    fontSize: 16,
    lineHeight: 24,
  },
  contextBox: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 12,
  },
  contextText: {
    fontSize: 14,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  actions: {
    padding: 24,
    paddingBottom: 60,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  actionText: {
    marginLeft: 12,
    fontSize: 15,
    fontWeight: '600',
  },
});
