import { useState, useEffect } from "react";
import { View, Text, Pressable, StyleSheet, ScrollView, Alert, Modal, Platform, ActivityIndicator } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { transactionsAPI } from "../utils/apiClient";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function UploadScreen() {
  const [modalVisible, setModalVisible] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileUri, setFileUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const router = useRouter();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = await AsyncStorage.getItem("token");
    if (!token) {
      router.replace("/login");
    } else {
      setIsAuthenticated(true);
    }
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "text/csv",
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        setFileName(file.name);
        setFileUri(file.uri);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to pick file");
      console.error(error);
    }
  };

  const handleDragOver = (e: any) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };

  const handleDragLeave = (e: any) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const handleDrop = (e: any) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      
      if (file.type !== "text/csv" && !file.name.endsWith('.csv')) {
        Alert.alert("Error", "Please upload a CSV file");
        return;
      }

      setFileName(file.name);
      const fileUrl = URL.createObjectURL(file);
      setFileUri(fileUrl);
    }
  };

  const uploadCSV = async () => {
    if (!fileUri || !fileName) {
      Alert.alert("Error", "Please select a CSV file first");
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      const response = await fetch(fileUri);
      const blob = await response.blob();
      formData.append("file", blob, fileName);

      const res = await transactionsAPI.uploadCSV(formData);
      
      Alert.alert(
        "✅ Upload Successful",
        `Imported: ${res.data.imported} transactions\nSkipped: ${res.data.skipped}`,
        [
          {
            text: "View Dashboard",
            onPress: () => {
              setModalVisible(false);
              router.push("/");
            }
          },
          { 
            text: "OK",
            onPress: () => setModalVisible(false)
          }
        ]
      );
      
      setFileName(null);
      setFileUri(null);
    } catch (error: any) {
      const msg = error.response?.data?.detail || "Upload failed";
      Alert.alert("Error", msg);
      console.error(error);
    } finally {
      setUploading(false);
    }
  };

  const downloadTemplate = () => {
    const csvContent = `date,amount,merchant_name,category,description
01-12-2025,1200.50,Grocery Store,food,Weekly groceries
05-12-2025,599.00,Netflix,subscriptions,Monthly subscription
10-12-2025,2500.00,Rent Payment,rent,Monthly rent`;

    if (Platform.OS === 'web') {
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'transaction_template.csv';
      link.click();
      window.URL.revokeObjectURL(url);
      Alert.alert("✅ Template Downloaded", "Check your Downloads folder for transaction_template.csv");
    } else {
      Alert.alert("Download", "Template download is available on web version");
    }
  };

  const DropZoneContent = () => {
    if (fileName) {
      return (
        <View style={styles.fileSelected}>
          <Text style={styles.fileSelectedIcon}>✓</Text>
          <Text style={styles.fileSelectedText}>{fileName}</Text>
          <Pressable onPress={() => { setFileName(null); setFileUri(null); }}>
            <Text style={styles.removeFileButton}>Remove</Text>
          </Pressable>
        </View>
      );
    }

    return (
      <>
        <Text style={styles.dropZoneIcon}>📂</Text>
        <Text style={styles.dropZoneTitle}>
          {Platform.OS === 'web' && dragActive ? "Drop your CSV here" : "Upload CSV File"}
        </Text>
        {Platform.OS === 'web' && (
          <Text style={styles.dropZoneSubtitle}>Drag & drop or click browse</Text>
        )}
        <Pressable style={styles.browseButton} onPress={pickDocument}>
          <Text style={styles.browseButtonText}>Browse Files</Text>
        </Pressable>
      </>
    );
  };

  if (isAuthenticated === null) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2196f3" />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>📤 Upload Transactions</Text>
      
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>💡 Quick Tip</Text>
        <Text style={styles.infoText}>
          Download your bank statement as CSV and upload it here. We'll automatically detect subscriptions and spending patterns.
        </Text>
      </View>

      <Pressable 
        style={styles.uploadButton}
        onPress={() => setModalVisible(true)}
      >
        <Text style={styles.uploadButtonIcon}>📁</Text>
        <Text style={styles.uploadButtonText}>Open Upload Modal</Text>
      </Pressable>

      {/* Upload Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Upload Transactions CSV</Text>
              <Pressable onPress={() => setModalVisible(false)}>
                <Text style={styles.closeButton}>✕</Text>
              </Pressable>
            </View>

            <ScrollView style={styles.modalBody}>
              {Platform.OS === 'web' ? (
                <div
                  style={{
                    ...styles.dropZone,
                    ...(dragActive ? styles.dropZoneActive : {}),
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                  }}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  <DropZoneContent />
                </div>
              ) : (
                <View style={styles.dropZone}>
                  <DropZoneContent />
                </View>
              )}

              <View style={styles.formatSection}>
                <View style={styles.formatHeader}>
                  <Text style={styles.formatTitle}>📋 CSV Format Requirements</Text>
                  <Pressable style={styles.downloadButton} onPress={downloadTemplate}>
                    <Text style={styles.downloadButtonText}>⬇️ Download Template</Text>
                  </Pressable>
                </View>

                <View style={styles.formatDetails}>
                  <Text style={styles.formatLabel}>Required Columns:</Text>
                  <View style={styles.columnsList}>
                    <View style={styles.columnItem}>
                      <Text style={styles.columnBullet}>•</Text>
                      <Text style={styles.columnText}>
                        <Text style={styles.columnName}>date</Text> - Format: DD-MM-YYYY (e.g., 01-12-2025)
                      </Text>
                    </View>
                    <View style={styles.columnItem}>
                      <Text style={styles.columnBullet}>•</Text>
                      <Text style={styles.columnText}>
                        <Text style={styles.columnName}>amount</Text> - Numeric value (e.g., 1200.50)
                      </Text>
                    </View>
                    <View style={styles.columnItem}>
                      <Text style={styles.columnBullet}>•</Text>
                      <Text style={styles.columnText}>
                        <Text style={styles.columnName}>merchant_name</Text> - Store/service name
                      </Text>
                    </View>
                  </View>

                  <Text style={[styles.formatLabel, { marginTop: 12 }]}>Optional Columns:</Text>
                  <View style={styles.columnsList}>
                    <View style={styles.columnItem}>
                      <Text style={styles.columnBullet}>•</Text>
                      <Text style={styles.columnText}>
                        <Text style={styles.columnName}>category</Text> - e.g., food, shopping, rent
                      </Text>
                    </View>
                    <View style={styles.columnItem}>
                      <Text style={styles.columnBullet}>•</Text>
                      <Text style={styles.columnText}>
                        <Text style={styles.columnName}>description</Text> - Additional notes
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.exampleBox}>
                  <Text style={styles.exampleTitle}>Example CSV:</Text>
                  <Text style={styles.exampleText}>
                    date,amount,merchant_name,category{"\n"}
                    01-12-2025,1200.50,Grocery Store,food{"\n"}
                    05-12-2025,599.00,Netflix,subscriptions
                  </Text>
                </View>
              </View>

              <Pressable
                style={[styles.uploadActionButton, (!fileUri || uploading) && styles.uploadActionButtonDisabled]}
                onPress={uploadCSV}
                disabled={!fileUri || uploading}
              >
                <Text style={styles.uploadActionButtonText}>
                  {uploading ? "⏳ Uploading..." : "⬆️ Upload to Server"}
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
  },
  container: {
    padding: 20,
    backgroundColor: "#f5f5f5",
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 20,
  },
  infoCard: {
    backgroundColor: "#e3f2fd",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: "#2196f3",
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1565c0",
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: "#424242",
    lineHeight: 20,
  },
  uploadButton: {
    backgroundColor: "#2196f3",
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  uploadButtonIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  uploadButtonText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#fff",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 16,
    width: "100%",
    maxWidth: 600,
    maxHeight: "90%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  closeButton: {
    fontSize: 24,
    color: "#757575",
    padding: 4,
  },
  modalBody: {
    padding: 20,
  },
  dropZone: {
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "#bdbdbd",
    borderRadius: 12,
    padding: 40,
    alignItems: "center",
    backgroundColor: "#fafafa",
    marginBottom: 24,
  },
  dropZoneActive: {
    borderColor: "#2196f3",
    backgroundColor: "#e3f2fd",
  },
  dropZoneIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  dropZoneTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#424242",
    marginBottom: 8,
  },
  dropZoneSubtitle: {
    fontSize: 14,
    color: "#757575",
    marginBottom: 16,
  },
  browseButton: {
    backgroundColor: "#2196f3",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  browseButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  fileSelected: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#e8f5e9",
    padding: 16,
    borderRadius: 8,
    width: "100%",
  },
  fileSelectedIcon: {
    fontSize: 24,
    color: "#2e7d32",
    marginRight: 12,
  },
  fileSelectedText: {
    flex: 1,
    fontSize: 14,
    color: "#2e7d32",
    fontWeight: "600",
  },
  removeFileButton: {
    color: "#d32f2f",
    fontSize: 14,
    fontWeight: "600",
  },
  formatSection: {
    backgroundColor: "#f5f5f5",
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  formatHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    flexWrap: "wrap",
  },
  formatTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  downloadButton: {
    backgroundColor: "#4caf50",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  downloadButtonText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  formatDetails: {
    marginBottom: 16,
  },
  formatLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#424242",
    marginBottom: 8,
  },
  columnsList: {
    marginLeft: 8,
  },
  columnItem: {
    flexDirection: "row",
    marginBottom: 6,
  },
  columnBullet: {
    fontSize: 14,
    color: "#757575",
    marginRight: 8,
  },
  columnText: {
    fontSize: 14,
    color: "#616161",
    flex: 1,
  },
  columnName: {
    fontWeight: "600",
    fontFamily: Platform.OS === 'web' ? "monospace" : "Courier",
    color: "#1976d2",
  },
  exampleBox: {
    backgroundColor: "#263238",
    borderRadius: 8,
    padding: 12,
  },
  exampleTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: "#b0bec5",
    marginBottom: 8,
  },
  exampleText: {
    fontFamily: Platform.OS === 'web' ? "monospace" : "Courier",
    fontSize: 12,
    color: "#aed581",
    lineHeight: 18,
  },
  uploadActionButton: {
    backgroundColor: "#4caf50",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  uploadActionButtonDisabled: {
    backgroundColor: "#bdbdbd",
  },
  uploadActionButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
