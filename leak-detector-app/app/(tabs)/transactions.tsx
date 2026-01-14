
import { useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from "react-native";
import { transactionsAPI } from "../../utils/apiClient";
import { Colors, Layout } from "../../constants/Theme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";

export default function TransactionsScreen() {
    const [loading, setLoading] = useState(true);
    const [transactions, setTransactions] = useState<any[]>([]);
    const router = useRouter();

    useEffect(() => {
        loadTransactions();
    }, []);

    const loadTransactions = async () => {
        const token = await AsyncStorage.getItem("auth_token");
        if (!token) return router.replace("/login");

        try {
            const res = await transactionsAPI.getAll();
            const txns = res.data.transactions || [];
            setTransactions(txns);
        } catch (e) {
            console.error("Failed to load transactions:", e);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    const renderItem = ({ item }: any) => (
        <View style={styles.card}>
            <View style={styles.row}>
                <Text style={styles.merchant}>{item.merchant_name}</Text>
                <Text style={styles.amount}>₹{parseFloat(item.amount).toFixed(2)}</Text>
            </View>
            <Text style={styles.date}>{new Date(item.date).toLocaleDateString('en-IN')}</Text>
            <Text style={styles.category}>{item.category}</Text>
        </View>
    );

    return (
        <View style={styles.container}>
            <Text style={styles.header}>TRANSACTIONS</Text>
            <FlatList
                data={transactions}
                renderItem={renderItem}
                keyExtractor={(item: any) => item.id.toString()}
                contentContainerStyle={{ paddingBottom: 20 }}
                ListEmptyComponent={
                    <View style={{ padding: 20, alignItems: 'center' }}>
                        <Text style={styles.merchant}>No transactions yet</Text>
                        <Text style={styles.date}>Upload CSV from Dashboard to see data</Text>
                    </View>
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
        padding: 20,
    },
    header: {
        fontSize: 28,
        fontWeight: "900",
        color: Colors.text,
        marginBottom: 20,
        letterSpacing: 2,
    },
    card: {
        backgroundColor: Colors.surface,
        padding: 16,
        marginBottom: 12,
        ...Layout.border,
        ...Layout.shadow,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    merchant: {
        fontSize: 16,
        fontWeight: "900",
        color: Colors.text,
    },
    amount: {
        fontSize: 16,
        fontWeight: "900",
        color: Colors.err,
    },
    date: {
        fontSize: 12,
        fontWeight: '700',
        color: "#666",
    },
    category: {
        fontSize: 11,
        fontWeight: '600',
        color: Colors.lightText,
        textTransform: 'uppercase',
        marginTop: 4,
    },
});
