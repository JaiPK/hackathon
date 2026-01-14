import { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, Gradients, Typography, Spacing, BorderRadius, Shadows } from '../constants/Theme';

const slides = [
    {
        icon: 'eye-outline' as const,
        title: 'Find Hidden Expenses',
        description: 'Automatically detect recurring subscriptions and micro-leaks in your spending',
    },
    {
        icon: 'bulb-outline' as const,
        title: 'AI-Powered Insights',
        description: 'Get personalized recommendations to save money and improve your financial health',
    },
    {
        icon: 'analytics-outline' as const,
        title: 'Track Everything',
        description: 'Analyze your transactions, set budgets, and export reports anytime',
    },
];

export default function OnboardingScreen() {
    const [currentSlide, setCurrentSlide] = useState(0);
    const router = useRouter();

    const handleNext = () => {
        if (currentSlide < slides.length - 1) {
            setCurrentSlide(currentSlide + 1);
        } else {
            completeOnboarding();
        }
    };

    const handleSkip = () => {
        completeOnboarding();
    };

    const completeOnboarding = async () => {
        await AsyncStorage.setItem('onboarding_complete', 'true');
        router.replace('/login');
    };

    const slide = slides[currentSlide];

    return (
        <View style={styles.container}>
            {/* Skip Button */}
            <Pressable style={styles.skipButton} onPress={handleSkip}>
                <Text style={styles.skipText}>Skip</Text>
            </Pressable>

            {/* Slide Content */}
            <View style={styles.slideContainer}>
                <View style={styles.iconContainer}>
                    <LinearGradient
                        colors={Gradients.primary}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.iconGradient}
                    >
                        <Ionicons name={slide.icon} size={56} color={Colors.surface} />
                    </LinearGradient>
                </View>

                <Text style={styles.title}>{slide.title}</Text>
                <Text style={styles.description}>{slide.description}</Text>
            </View>

            {/* Pagination Dots */}
            <View style={styles.pagination}>
                {slides.map((_, index) => (
                    <View
                        key={index}
                        style={[
                            styles.dot,
                            index === currentSlide && styles.activeDot,
                        ]}
                    />
                ))}
            </View>

            {/* Next/Get Started Button */}
            <Pressable style={styles.button} onPress={handleNext}>
                <LinearGradient
                    colors={Gradients.primary}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.buttonGradient}
                >
                    <Text style={styles.buttonText}>
                        {currentSlide === slides.length - 1 ? 'Get Started' : 'Next'}
                    </Text>
                </LinearGradient>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
        padding: Spacing.lg,
    },
    skipButton: {
        alignSelf: 'flex-end',
        padding: Spacing.sm,
    },
    skipText: {
        ...Typography.body,
        color: Colors.textSecondary,
    },
    slideContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
    },
    iconContainer: {
        marginBottom: Spacing.xxl,
    },
    iconGradient: {
        width: 120,
        height: 120,
        borderRadius: BorderRadius.xl,
        alignItems: 'center',
        justifyContent: 'center',
        ...Shadows.lg,
    },
    title: {
        ...Typography.h1,
        color: Colors.text,
        textAlign: 'center',
        marginBottom: Spacing.md,
    },
    description: {
        ...Typography.body,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 24,
    },
    pagination: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: Spacing.sm,
        marginBottom: Spacing.xl,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: Colors.border,
    },
    activeDot: {
        width: 24,
        backgroundColor: Colors.primary,
    },
    button: {
        borderRadius: BorderRadius.md,
        overflow: 'hidden',
        ...Shadows.sm,
    },
    buttonGradient: {
        paddingVertical: Spacing.md,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonText: {
        ...Typography.bodyBold,
        color: Colors.surface,
    },
});
