import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { TabNavigator } from './TabNavigator';
import { ConversationScreen } from '../screens/dm/ConversationScreen';
import { EditProfileScreen } from '../screens/profile/EditProfileScreen';
import { NotificationsScreen } from '../screens/profile/NotificationsScreen';
import { AdminScreen } from '../screens/admin/AdminScreen';
import { ManageUsersScreen } from '../screens/admin/ManageUsersScreen';
import { UserDetailScreen } from '../screens/admin/UserDetailScreen';
import { ReportsScreen } from '../screens/admin/ReportsScreen';
import { ReportDetailScreen } from '../screens/admin/ReportDetailScreen';
import { AnalyticsScreen } from '../screens/admin/AnalyticsScreen';
import { CreatePostModal } from '../screens/feed/CreatePostModal';
import { PostDetailScreen } from '../screens/feed/PostDetailScreen';
import { QuestionDetailScreen } from '../screens/qa/QuestionDetailScreen';
import { AskQuestionModal } from '../screens/qa/AskQuestionModal';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { AddJourneyPostModal } from '../screens/profile/AddJourneyPostModal';
import { useAuth } from '../hooks/useAuth';
import { Post, Profile, Question } from '../types';

export type MainStackParamList = {
  Tabs: undefined;
  Conversation: { conversationId?: string; otherProfile?: Profile; targetUserId?: string };
  EditProfile: undefined;
  Profile: { userId?: string };
  AddJourney: undefined;
  Notifications: undefined;
  Admin: undefined;
  ManageUsers: undefined;
  UserDetail: { userId: string };
  ReviewReports: undefined;
  ReportDetail: { reportId: string };
  AdminAnalytics: undefined;
  CreatePost: undefined;
  PostDetail: { post: Post & { profiles: Profile } };
  QuestionDetail: { question: Question & { profiles: Profile } };
  AskQuestion: undefined;
};

const Stack = createStackNavigator<MainStackParamList>();

export const MainNavigator = () => {
  const { profile } = useAuth();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="Tabs" component={TabNavigator} />
      <Stack.Screen 
        name="PostDetail" 
        component={PostDetailScreen} 
        options={{ headerShown: true, title: 'Post' }}
      />
      <Stack.Screen 
        name="QuestionDetail" 
        component={QuestionDetailScreen} 
        options={{ headerShown: true, title: 'Question' }}
      />
      <Stack.Screen 
        name="AskQuestion" 
        component={AskQuestionModal} 
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen 
        name="Profile" 
        component={ProfileScreen} 
        options={{ headerShown: true }}
      />
      <Stack.Screen 
        name="EditProfile" 
        component={EditProfileScreen} 
        options={{ headerShown: true, title: 'Edit Profile' }}
      />
      <Stack.Screen 
        name="Notifications" 
        component={NotificationsScreen} 
        options={{ headerShown: true, title: 'Notifications' }}
      />
      <Stack.Screen 
        name="AddJourney" 
        component={AddJourneyPostModal} 
        options={{ presentation: 'modal' }}
      />
      
      {/* Admin Routes */}
      <Stack.Screen name="Admin" component={AdminScreen} />
      <Stack.Screen name="ManageUsers" component={ManageUsersScreen} options={{ headerShown: true, title: 'Manage Users' }} />
      <Stack.Screen name="UserDetail" component={UserDetailScreen} options={{ headerShown: true, title: 'User Details' }} />
      <Stack.Screen name="ReviewReports" component={ReportsScreen} options={{ headerShown: true, title: 'Reports' }} />
      <Stack.Screen name="ReportDetail" component={ReportDetailScreen} options={{ headerShown: true, title: 'Report Details' }} />
      <Stack.Screen name="AdminAnalytics" component={AnalyticsScreen} options={{ headerShown: true, title: 'Analytics' }} />

      <Stack.Screen 
        name="Conversation" 
        component={ConversationScreen} 
        options={{ headerShown: true, title: 'Chat' }}
      />
      <Stack.Screen 
        name="CreatePost" 
        component={CreatePostModal} 
        options={{ presentation: 'modal' }}
      />
    </Stack.Navigator>
  );
};
