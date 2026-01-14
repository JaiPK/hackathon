import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Switch, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authStorage } from '../../utils/authStorage';
import { transactionsAPI } from '../../utils/apiClient';
import { Colors, Gradients, Typography, Spacing, BorderRadius, Shadows } from '../../constants/Theme';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';

export default function SettingsScreen() {
    const [user, setUser] = useState<any>(null);
    const [notifications, setNotifications] = useState(true);
    const [uploading, setUploading] = useState(false);
    const router = useRouter();

    useEffect(() => {
        loadUserData();
    }, []);

    const loadUserData = async () => {
        const userData = await authStorage.getUser();
        setUser(userData);
    };

    const handleImportCSV = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: 'text/csv',
                copyToCacheDirectory: true,
            });

            if (result.canceled) return;

            const file = result.assets[0];
            setUploading(true);

            // Read file content
            const content = await FileSystem.readAsStringAsync(file.uri);

            // Create FormData
            const formData = new FormData();
            formData.append('file', {
                uri: file.uri,
                name: file.name,
                type: 'text/csv',
            } as any);

            // Upload to backend
            const token = await authStorage.getToken();
            const response = await fetch(`${transactionsAPI.baseURL}/transactions/import-csv`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
                body: formData,
            });

            const data = await response.json();

            if (data.success) {
                Alert.alert(
                    'Import Complete',
                    `Imported: ${data.imported}\nDuplicates Skipped: ${data.duplicates}\nErrors: ${data.errors}`,
                    [{ text: 'OK' }]
                );
            } else {
                Alert.alert('Error', data.detail || 'Import failed');
            }
        } catch (error: any) {
            console.error('Import error:', error);
            Alert.alert('Error', 'Failed to import CSV: ' + error.message);
        } finally {
            setUploading(false);
        }
    };

    const handleExportData = async () => {
        try {
            // Get actual transactions
            const res = await transactionsAPI.getAll();
            const txns = res.data.transactions || [];

            // Build CSV
            let csvContent = "Date,Merchant,Amount,Category\n";
            txns.forEach((t: any) => {
                csvContent += `${t.date},${t.merchant_name},${t.amount},${t.category}\n`;
            });

            const fileUri = FileSystem.documentDirectory! + 'leak_detector_export.csv';
            await FileSystem.writeAsStringAsync(fileUri, csvContent);

            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(fileUri, {
                    mimeType: 'text/csv',
                    dialogTitle: 'Export Transaction Data'
                });
            } else {
                Alert.alert('Success', 'Data exported successfully');
            }
        } catch (error) {
            console.error('Export error:', error);
            Alert.alert('Error', 'Failed to export data');
        }
    };

    const handleClearData = () => {
        Alert.alert(
            'Clear All Data?',
            'This will delete all your transactions and analysis. This cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Clear',
                    style: 'destructive',
                    onPress: async () => {
                        // TODO: Call backend to clear transactions
                        Alert.alert('Success', 'All data cleared');
                    },
                },
            ]
        );
    };

    const handleLogout = async () => {
        Alert.alert(
            'Logout',
            'Are you sure you want to logout?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Logout',
                    style: 'destructive',
                    onPress: async () => {
                        await authStorage.clearAuth();
                        router.replace('/login');
                    },
                },
            ]
        );
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <Text style={styles.header}>Settings</Text>

            {/* User Info Section */}
            {user && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Account</Text>
                    <View style={styles.card}>
                        <View style={styles.row}>
                            <View style={styles.userIcon}>
                                <Text style={styles.userIconText}>
                                    {user.email ? user.email[0].toUpperCase() : '?'}
                                </Text>
                            </View>
                            <View style={styles.userInfo}>
                                <Text style={styles.userEmail}>{user.email}</Text>
                                <Text style={styles.userSubtext}>Free Plan</Text>
                            </View>
                        </View>
                    </View>
                </View>
            )}

            {/* Preferences Section */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Preferences</Text>
                <View style={styles.card}>
                    <View style={styles.settingRow}>
                        <View>
                            <Text style={styles.settingLabel}>Leak Alerts</Text>
                            <Text style={styles.settingDescription}>Get notified about detected leaks</Text>
                        </View>
                        <Switch
                            value={notifications}
                            onValueChange={setNotifications}
                            trackColor={{ false: Colors.border, true: Colors.primary + '40' }}
                            thumbColor={notifications ? Colors.primary : Colors.textLight}
                        />
                    </View>
                </View>
            </View>

            {/* Data Section */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Data</Text>
                <View style={styles.card}>
                    <Pressable style={styles.menuItem} onPress={handleImportCSV} disabled={uploading}>
                        <Ionicons name="cloud-upload-outline" size={24} color={uploading ? Colors.textLight : Colors.primary} style={{ marginRight: Spacing.md }} />
                        <View style={styles.menuContent}>
                            <Text style={[styles.menuLabel, uploading && { color: Colors.textLight }]}>Import CSV</Text>
                            <Text style={styles.menuDescription}>Upload bank statement to import</Text>
                        </View>
                        {uploading && <ActivityIndicator size="small" color={Colors.primary} />}
                    </Pressable>

                    <View style={styles.divider} />

                    <Pressable style={styles.menuItem} onPress={handleExportData}>
                        <Ionicons name="cloud-download-outline" size={24} color={Colors.success} style={{ marginRight: Spacing.md }} />
                        <View style={styles.menuContent}>
                            <Text style={styles.menuLabel}>Export Data</Text>
                            <Text style={styles.menuDescription}>Download your transactions as CSV</Text>
                        </View>
                    </Pressable>

                    <View style={styles.divider} />

                    <Pressable style={styles.menuItem} onPress={handleClearData}>
                        <Ionicons name="trash-outline" size={24} color={Colors.danger} style={{ marginRight: Spacing.md }} />
                        <View style={styles.menuContent}>
                            <Text style={[styles.menuLabel, { color: Colors.danger }]}>Clear All Data</Text>
                            <Text style={styles.menuDescription}>Remove all transactions</Text>
                        </View>
                    </Pressable>
                </View>
            </View>

            {/* About Section */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>About</Text>
                <View style={styles.card}>
                    <View style={styles.aboutRow}>
                        <Text style={styles.aboutLabel}>Version</Text>
                        <Text style={styles.aboutValue}>1.0.0</Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.aboutRow}>
                        <Text style={styles.aboutLabel}>Developer</Text>
                        <Text style={styles.aboutValue}>Leak Detector Team</Text>
                    </View>
                </View>
            </View>

            {/* Logout Button */}
            <Pressable style={styles.logoutButton} onPress={handleLogout}>
                <Text style={styles.logoutText}>Logout</Text>
            </Pressable>

            <Text style={styles.footer}>Made with ❤️ for better financial health</Text>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    content: {
        padding: Spacing.lg,
    },
    header: {
        ...Typography.h2,
        color: Colors.text,
        marginBottom: Spacing.lg,
    },
    section: {
        marginBottom: Spacing.lg,
    },
    sectionTitle: {
        ...Typography.small,
        color: Colors.textSecondary,
        fontWeight: '600',
        textTransform: 'uppercase',
        marginBottom: Spacing.sm,
    },
    card: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        ...Shadows.sm,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    userIcon: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: Colors.primary + '20',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: Spacing.md,
    },
    userIconText: {
        ...Typography.h3,
        color: Colors.primary,
    },
    userInfo: {
        flex: 1,
    },
    userEmail: {
        ...Typography.bodyBold,
        color: Colors.text,
        marginBottom: 2,
    },
    userSubtext: {
        ...Typography.small,
        color: Colors.textSecondary,
    },
    settingRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    settingLabel: {
        ...Typography.bodyBold,
        color: Colors.text,
        marginBottom: 2,
    },
    settingDescription: {
        ...Typography.small,
        color: Colors.textSecondary,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: Spacing.sm,
    },
    menuIcon: {
        fontSize: 24,
        marginRight: Spacing.md,
    },
    menuContent: {
        flex: 1,
    },
    menuLabel: {
        ...Typography.bodyBold,
        color: Colors.text,
        marginBottom: 2,
    },
    menuDescription: {
        ...Typography.small,
        color: Colors.textSecondary,
    },
    divider: {
        height: 1,
        backgroundColor: Colors.border,
        marginVertical: Spacing.sm,
    },
    aboutRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: Spacing.sm,
    },
    aboutLabel: {
        ...Typography.body,
        color: Colors.textSecondary,
    },
    aboutValue: {
        ...Typography.bodyBold,
        color: Colors.text,
    },
    logoutButton: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.md,
        paddingVertical: Spacing.md,
        alignItems: 'center',
        marginTop: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.danger,
    },
    logoutText: {
        ...Typography.bodyBold,
        color: Colors.danger,
    },
    footer: {
        ...Typography.small,
        color: Colors.textLight,
        textAlign: 'center',
        marginTop: Spacing.xl,
        marginBottom: Spacing.xxl,
    },
});
