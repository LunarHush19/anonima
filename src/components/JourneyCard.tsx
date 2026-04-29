import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { JourneyPost } from '../types';
import { format } from 'date-fns';

interface JourneyCardProps {
  item: JourneyPost;
}

export const JourneyCard: React.FC<JourneyCardProps> = ({ item }) => {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.timelineContainer}>
        <View style={[styles.dot, { backgroundColor: colors.primary }]} />
        <View style={[styles.line, { backgroundColor: colors.border }]} />
      </View>
      
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
          {item.milestone_date && (
            <Text style={[styles.date, { color: colors.textMuted }]}>
              {format(new Date(item.milestone_date), 'MMM d, yyyy')}
            </Text>
          )}
        </View>
        
        {item.body && (
          <Text style={[styles.body, { color: colors.text }]}>{item.body}</Text>
        )}
        
        {item.image_url && (
          <Image 
            source={{ uri: item.image_url }} 
            style={styles.image} 
            resizeMode="cover"
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 0,
  },
  timelineContainer: {
    alignItems: 'center',
    marginRight: 16,
    width: 20,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 20,
    zIndex: 1,
  },
  line: {
    width: 2,
    flex: 1,
    marginTop: -10,
  },
  card: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
    marginRight: 8,
  },
  date: {
    fontSize: 12,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  image: {
    width: '100%',
    height: 150,
    borderRadius: 12,
  },
});
