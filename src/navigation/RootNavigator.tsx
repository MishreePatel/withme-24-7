import React, { useEffect, useState } from 'react';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import WelcomeScreen from '../screens/WelcomeScreen';
import LoginScreen from '../screens/LoginScreen';
import SignUpScreen from '../screens/SignUpScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import ResetPasswordScreen from '../screens/ResetPasswordScreen';
import DashboardScreen from '../screens/DashboardScreen';
import AboutScreen from '../screens/AboutScreen';
import TrustedCircleScreen from '../screens/TrustedCircleScreen';
import SosAlertScreen from '../screens/SosAlertScreen';
import AppLockedScreen from '../screens/AppLockedScreen';
import WellbeingJournalScreen from '../screens/WellbeingJournalScreen';
import SafetyTipsScreen from '../screens/SafetyTipsScreen';
import CheckInScreen from '../screens/CheckInScreen';
import AftercareCheckInScreen from '../screens/AftercareCheckInScreen';
import KidInCarScreen from '../screens/KidInCarScreen';
import { View } from 'react-native';
import AiHelper from '../components/AiHelper';
import { Notifications } from '../notifications/notify';
import { auth } from '../firebase/config';

export type RootStackParamList = {
  Welcome: undefined;
  Login: undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
  ResetPassword: { email?: string } | undefined;
  Dashboard: undefined;
  About: undefined;
  TrustedCircle: undefined;
  SosAlert: undefined;
  AppLocked: { justLocked?: boolean } | undefined;
  WellbeingJournal: { afterSos?: boolean } | undefined;
  SafetyTips: undefined;
  CheckIn: undefined;
  AftercareCheckIn: undefined;
  KidInCar: undefined;
};

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const [routeName, setRouteName] = useState<string | undefined>(undefined);
  // Tapping a WithMe notification opens the matching page (only when logged in).
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const type = response.notification.request.content.data?.type;
      if (!auth.currentUser || !navigationRef.isReady()) return;
      if (type === 'aftercare') navigationRef.navigate('AftercareCheckIn');
      if (type === 'kidInCar') navigationRef.navigate('KidInCar');
    });
    return () => sub.remove();
  }, []);

  return (
    <View style={{ flex: 1 }}>
    <NavigationContainer
      ref={navigationRef}
      onReady={() => setRouteName(navigationRef.getCurrentRoute()?.name)}
      onStateChange={() => setRouteName(navigationRef.getCurrentRoute()?.name)}
    >
      <Stack.Navigator
        initialRouteName="Welcome"
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="SignUp" component={SignUpScreen} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
        <Stack.Screen
          name="Dashboard"
          component={DashboardScreen}
          options={{ gestureEnabled: false }}
        />
        <Stack.Screen name="About" component={AboutScreen} />
        <Stack.Screen name="TrustedCircle" component={TrustedCircleScreen} />
        <Stack.Screen
          name="SosAlert"
          component={SosAlertScreen}
          options={{ gestureEnabled: false, animation: 'fade' }}
        />
        <Stack.Screen name="WellbeingJournal" component={WellbeingJournalScreen} />
        <Stack.Screen name="SafetyTips" component={SafetyTipsScreen} />
        <Stack.Screen name="CheckIn" component={CheckInScreen} />
        <Stack.Screen name="AftercareCheckIn" component={AftercareCheckInScreen} />
        <Stack.Screen name="KidInCar" component={KidInCarScreen} />
        <Stack.Screen
          name="AppLocked"
          component={AppLockedScreen}
          options={{ gestureEnabled: false, animation: 'fade' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
    <AiHelper routeName={routeName} />
    </View>
  );
}