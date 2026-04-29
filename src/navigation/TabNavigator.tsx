import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { FeedScreen } from '../screens/feed/FeedScreen';
import { QAScreen } from '../screens/qa/QAScreen';
import { MessagesScreen } from '../screens/dm/MessagesScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { CreatePostModal } from '../screens/feed/CreatePostModal';
import { AdminScreen } from '../screens/admin/AdminScreen';
import { useTheme } from '../hooks/useTheme';
import { useAuth } from '../hooks/useAuth';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';

const Tab = createBottomTabNavigator();

const CustomTabBarButton = ({ children, onPress }: any) => {
  return (
    <TouchableOpacity
      style={styles.customButtonContainer}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={styles.customButton}>
        {children}
      </View>
    </TouchableOpacity>
  );
};

export const TabNavigator = () => {
  const { colors, isDark } = useTheme();
  const { profile } = useAuth();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          height: 60,
          paddingBottom: 5,
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarIcon: ({ color, size, focused }) => {
          let iconName: any;

          if (route.name === 'Feed') iconName = 'home';
          else if (route.name === 'QA') iconName = 'help-circle';
          else if (route.name === 'Messages') iconName = 'message-circle';
          else if (route.name === 'Profile') iconName = 'user';
          else if (route.name === 'Admin') iconName = 'shield';

          return (
            <View style={styles.iconContainer}>
              <Feather name={iconName} size={24} color={color} />
              {focused && (
                <Text style={[styles.tabLabel, { color: COLORS.primary }]}>
                  {route.name}
                </Text>
              )}
            </View>
          );
        },
      })}
    >
      <Tab.Screen name="Feed" component={FeedScreen} />
      <Tab.Screen name="QA" component={QAScreen} />
      <Tab.Screen 
        name="Post" 
        component={CreatePostModal} 
        options={{
          tabBarButton: (props) => (
            <CustomTabBarButton {...props}>
              <Feather name="plus" size={32} color="#FFF" />
            </CustomTabBarButton>
          ),
        }}
      />
      <Tab.Screen 
        name="Messages" 
        component={MessagesScreen} 
        options={{
          tabBarBadge: 3,
          tabBarBadgeStyle: {
            backgroundColor: COLORS.danger,
            color: '#FFF',
            fontSize: 10,
          },
        }}
      />
      <Tab.Screen name="Profile" component={ProfileScreen} />
      {profile?.role === 'admin' && (
        <Tab.Screen name="Admin" component={AdminScreen} />
      )}
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    top: 5,
  },
  tabLabel: {
    fontSize: 10,
    marginTop: 2,
    fontWeight: '600',
  },
  customButtonContainer: {
    top: -20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  customButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
});
