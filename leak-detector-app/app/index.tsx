import { useEffect } from 'react';
import { useRouter, useSegments } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authStorage } from '../utils/authStorage';

export default function Index() {
    const router = useRouter();
    const segments = useSegments();

    useEffect(() => {
        checkInitialRoute();
    }, []);

    const checkInitialRoute = async () => {
        try {
            // Check if onboarding is complete
            const onboardingComplete = await AsyncStorage.getItem('onboarding_complete');

            // Check if user is logged in
            const token = await authStorage.getToken();

            if (!onboardingComplete) {
                // First time user - show onboarding
                router.replace('/onboarding');
            } else if (!token) {
                // Onboarding done but not logged in
                router.replace('/login');
            } else {
                // User is logged in - go to main app
                router.replace('/(tabs)');
            }
        } catch (error) {
            console.error('Error checking initial route:', error);
            router.replace('/login');
        }
    };

    // Return null while checking
    return null;
}
