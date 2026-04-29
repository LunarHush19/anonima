import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  Dimensions, 
  ActivityIndicator,
  Image
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { supabase } from '../../lib/supabase';
import { LineChart, BarChart, PieChart } from 'react-native-chart-kit';

const screenWidth = Dimensions.get('window').width;

export const AnalyticsScreen = () => {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(true);
  const [topUsers, setTopUsers] = useState<any[]>([]);
  const [typeData, setTypeData] = useState<any[]>([]);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      // 1. Fetch Top 5 Active Users
      const { data: top } = await supabase
        .from('profiles')
        .select('*, posts(id, count)')
        .limit(5);
      
      if (top) {
        const sorted = top.sort((a: any, b: any) => (b.posts[0]?.count || 0) - (a.posts[0]?.count || 0));
        setTopUsers(sorted);
      }

      // 2. Fetch Post Type Breakdown
      const { data: posts } = await supabase.from('posts').select('post_type');
      if (posts) {
        const counts = posts.reduce((acc: any, curr: any) => {
          acc[curr.post_type] = (acc[curr.post_type] || 0) + 1;
          return acc;
        }, {});

        setTypeData([
          { name: 'Thoughts', population: counts.thought || 0, color: '#6C63FF', legendFontColor: colors.text, legendFontSize: 12 },
          { name: 'Quotes', population: counts.quote || 0, color: '#4ECDC4', legendFontColor: colors.text, legendFontSize: 12 },
          { name: 'Journey', population: counts.journey || 0, color: '#FF6B6B', legendFontColor: colors.text, legendFontSize: 12 },
        ]);
      }

    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const chartConfig = {
    backgroundGradientFrom: colors.surface,
    backgroundGradientTo: colors.surface,
    color: (opacity = 1) => `rgba(108, 99, 255, ${opacity})`,
    labelColor: (opacity = 1) => colors.text,
    style: {
      borderRadius: 16
    },
    propsForDots: {
      r: "6",
      strokeWidth: "2",
      stroke: colors.primary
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
      <Text style={[styles.title, { color: colors.text }]}>Analytics Dashboard</Text>

      <View style={styles.chartSection}>
        <Text style={[styles.chartTitle, { color: colors.text }]}>New Signups (Last 7 Days)</Text>
        <LineChart
          data={{
            labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
            datasets: [{ data: [12, 19, 15, 22, 30, 25, 35] }] // Mocked
          }}
          width={screenWidth - 32}
          height={220}
          chartConfig={chartConfig}
          bezier
          style={styles.chart}
        />
      </View>

      <View style={styles.chartSection}>
        <Text style={[styles.chartTitle, { color: colors.text }]}>Post Volume (Last 7 Days)</Text>
        <BarChart
          data={{
            labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
            datasets: [{ data: [45, 52, 38, 65, 80, 72, 95] }] // Mocked
          }}
          width={screenWidth - 32}
          height={220}
          chartConfig={chartConfig}
          yAxisLabel=""
          yAxisSuffix=""
          style={styles.chart}
        />
      </View>

      <View style={styles.chartSection}>
        <Text style={[styles.chartTitle, { color: colors.text }]}>Post Type Distribution</Text>
        <PieChart
          data={typeData}
          width={screenWidth - 32}
          height={200}
          chartConfig={chartConfig}
          accessor={"population"}
          backgroundColor={"transparent"}
          paddingLeft={"15"}
          center={[10, 0]}
          absolute
        />
      </View>

      <View style={styles.topUsersSection}>
        <Text style={[styles.chartTitle, { color: colors.text, marginBottom: 16 }]}>Top 5 Most Active Users</Text>
        {topUsers.map((user, index) => (
          <View key={user.id} style={[styles.userRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.rank, { color: colors.textMuted }]}>#{index + 1}</Text>
            <Image 
              source={{ uri: `https://api.dicebear.com/7.x/${user.avatar_style || 'adventurer'}/svg?seed=${user.avatar_seed || user.username}` }} 
              style={styles.avatar} 
            />
            <Text style={[styles.username, { color: colors.text }]}>@{user.username}</Text>
            <Text style={[styles.count, { color: colors.primary }]}>{user.posts[0]?.count || 0} posts</Text>
          </View>
        ))}
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 24,
  },
  chartSection: {
    marginBottom: 32,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  topUsersSection: {
    marginBottom: 40,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  rank: {
    fontSize: 16,
    fontWeight: 'bold',
    width: 30,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginHorizontal: 12,
  },
  username: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  count: {
    fontSize: 14,
    fontWeight: 'bold',
  },
});
