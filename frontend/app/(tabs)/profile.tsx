import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  useColorScheme,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { QuadrangularTheme, BlockColors, getTheme } from '../../constants/theme';
import { updateProfile } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import { CustomAlert, useCustomAlert } from '../../components/CustomAlert';

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const theme = getTheme(colorScheme === 'dark');
  const { alertState, showAlert, hideAlert } = useCustomAlert();
  const [showEditModal, setShowEditModal] = useState(false);
  const [displayName, setDisplayName] = useState(user?.displayName || user?.email?.split('@')[0] || 'Usuario');
  const [editingName, setEditingName] = useState(displayName);
  const [saving, setSaving] = useState(false);

  // Sync with user changes
  useEffect(() => {
    if (user?.displayName) {
      setDisplayName(user.displayName);
      setEditingName(user.displayName);
    }
  }, [user]);

  // Get first letter of displayName for avatar
  const getInitial = () => {
    return displayName.charAt(0).toUpperCase();
  };

  const handleSaveProfile = async () => {
    if (!editingName.trim()) {
      showAlert('Error', 'El nombre no puede estar vacío', [{ text: 'OK' }], 'alert-circle');
      return;
    }
    
    setSaving(true);
    try {
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, {
          displayName: editingName,
        });
        setDisplayName(editingName);
        setShowEditModal(false);
        showAlert('✅ Éxito', 'Perfil actualizado correctamente', [{ text: 'OK' }], 'checkmark-circle');
      }
    } catch (error: any) {
      console.error('Error updating profile:', error);
      showAlert('Error', 'No se pudo actualizar el perfil', [{ text: 'OK' }], 'alert-circle');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    showAlert(
      'Cerrar Sesión',
      '¿Estás seguro que deseas cerrar sesión?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar Sesión',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            router.replace('/auth/login');
          },
        },
      ],
      'log-out'
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background.primary }]}>
      <ScrollView>
        {/* Header con avatar con inicial */}
        <View style={[styles.header, { backgroundColor: theme.background.secondary, borderBottomColor: theme.background.card }]}>
        <View style={styles.avatarContainer}>
          <Text style={styles.avatarInitial}>{getInitial()}</Text>
        </View>
        <Text style={[styles.displayName, { color: theme.text.primary }]}>{displayName}</Text>
        <TouchableOpacity
          style={[styles.editProfileButton, { backgroundColor: theme.background.card }]}
          onPress={() => setShowEditModal(true)}
        >
          <Ionicons name="create-outline" size={18} color={QuadrangularTheme.purple} />
          <Text style={styles.editProfileText}>Editar Perfil</Text>
        </TouchableOpacity>
      </View>

      {/* Conexión YouTube Playlists */}
      <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text.primary }]}>Importar Canciones</Text>
          <View style={[styles.connectionCard, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}>
          <View style={[styles.connectionIcon, { backgroundColor: '#FF0000' }]}>
            <Ionicons name="logo-youtube" size={28} color="#fff" />
          </View>
          <View style={styles.connectionInfo}>
            <Text style={[styles.connectionTitle, { color: theme.text.primary }]}>YouTube</Text>
            <Text style={styles.connectionSubtitle}>
              ✓ Importación por link habilitada
            </Text>
            <Text style={styles.connectionNote}>
              Vincula playlists públicas o sin listar desde YouTube
            </Text>
          </View>
          <Ionicons name="checkmark-circle" size={28} color="#4CAF50" />
        </View>
      </View>

      {/* Acerca de la App */}
      <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text.primary }]}>Acerca de la App</Text>
          <View style={[styles.infoCard, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}>
            <Text style={[styles.infoText, { color: theme.text.secondary }]}>
              <Text style={[styles.infoTextBold, { color: theme.text.primary }]}>Worship List</Text> te ayuda a crear listas de adoración
            dinámicas usando IA para analizar canciones desde YouTube.{'\n\n'}
            La app analiza tonalidades, velocidad (BPM), y genera etiquetas inteligentes
            para organizar tu repertorio. Crea listados por bloques (Rápidas, Lentas, Ofrenda, Final)
            y exporta a PDF para tus músicos.
          </Text>
        </View>
      </View>

      {/* Características */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.text.primary }]}>Características</Text>
        
        <View style={[styles.featureCard, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}>
          <View style={[styles.featureIcon, { backgroundColor: QuadrangularTheme.purple }]}>
            <Ionicons name="musical-notes" size={24} color="#fff" />
          </View>
          <View style={styles.featureInfo}>
            <Text style={[styles.featureTitle, { color: theme.text.primary }]}>Análisis con IA</Text>
            <Text style={[styles.featureText, { color: theme.text.secondary }]}>
              Gemini analiza las canciones para extraer tono, BPM, tema y etiquetas
            </Text>
          </View>
        </View>

        <View style={[styles.featureCard, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}>
          <View style={[styles.featureIcon, { backgroundColor: QuadrangularTheme.blue }]}>
            <Ionicons name="search" size={24} color="#fff" />
          </View>
          <View style={styles.featureInfo}>
            <Text style={[styles.featureTitle, { color: theme.text.primary }]}>Búsqueda Inteligente</Text>
            <Text style={[styles.featureText, { color: theme.text.secondary }]}>
              Busca por etiquetas, tono, nombre o artista. La IA sugiere basado en el tema
            </Text>
          </View>
        </View>

        <View style={[styles.featureCard, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}>
          <View style={[styles.featureIcon, { backgroundColor: QuadrangularTheme.red }]}>
            <Ionicons name="cloud-upload" size={24} color="#fff" />
          </View>
          <View style={styles.featureInfo}>
            <Text style={[styles.featureTitle, { color: theme.text.primary }]}>Importación Flexible</Text>
            <Text style={[styles.featureText, { color: theme.text.secondary }]}>
              Carga individual o masiva desde YouTube. Vincula playlists para sincronizar
            </Text>
          </View>
        </View>

        <View style={[styles.featureCard, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}>
          <View style={[styles.featureIcon, { backgroundColor: QuadrangularTheme.yellow }]}>
            <Ionicons name="document-text" size={24} color="#fff" />
          </View>
          <View style={styles.featureInfo}>
            <Text style={[styles.featureTitle, { color: theme.text.primary }]}>Exportar a PDF</Text>
            <Text style={[styles.featureText, { color: theme.text.secondary }]}>
              Genera PDFs con bloques, tonos y cambios para compartir con tu equipo
            </Text>
          </View>
        </View>
      </View>

      {/* Simbología Cuadrangular (Colores) */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.text.primary }]}>Significado de Colores</Text>
        <Text style={[styles.sectionDescription, { color: theme.text.secondary }]}>
          Los colores de los bloques representan el Evangelio Cuadrangular:
        </Text>
        
        <View style={[styles.symbolCard, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}>
          <View style={[styles.symbolIcon, { backgroundColor: BlockColors.rapidas }]} />
          <View style={styles.symbolInfo}>
            <Text style={[styles.symbolTitle, { color: theme.text.primary }]}>Rojo - Jesucristo Salvador</Text>
            <Text style={[styles.symbolText, { color: theme.text.secondary }]}>Canciones Rápidas de Salvación y Victoria</Text>
          </View>
        </View>
        
        <View style={[styles.symbolCard, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}>
          <View style={[styles.symbolIcon, { backgroundColor: BlockColors.ofrenda }]} />
          <View style={styles.symbolInfo}>
            <Text style={[styles.symbolTitle, { color: theme.text.primary }]}>Amarillo - Jesucristo Bautizador</Text>
            <Text style={[styles.symbolText, { color: theme.text.secondary }]}>Momento de Ofrenda y Gratitud</Text>
          </View>
        </View>
        
        <View style={[styles.symbolCard, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}>
          <View style={[styles.symbolIcon, { backgroundColor: BlockColors.lentas }]} />
          <View style={styles.symbolInfo}>
            <Text style={[styles.symbolTitle, { color: theme.text.primary }]}>Azul - Jesucristo Sanador</Text>
            <Text style={[styles.symbolText, { color: theme.text.secondary }]}>Canciones Lentas de Adoración Íntima</Text>
          </View>
        </View>
        
        <View style={[styles.symbolCard, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}>
          <View style={[styles.symbolIcon, { backgroundColor: BlockColors.final }]} />
          <View style={styles.symbolInfo}>
            <Text style={[styles.symbolTitle, { color: theme.text.primary }]}>Morado - Jesucristo Rey que Viene</Text>
            <Text style={[styles.symbolText, { color: theme.text.secondary }]}>Canción Final de Envío</Text>
          </View>
        </View>
      </View>

      {/* Botón de Cerrar Sesión */}
      <TouchableOpacity style={[styles.signOutButton, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]} onPress={handleSignOut}>
        <Ionicons name="log-out-outline" size={20} color={QuadrangularTheme.error} />
        <Text style={[styles.signOutText, { color: QuadrangularTheme.error }]}>Cerrar Sesión</Text>
      </TouchableOpacity>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: theme.text.disabled }]}>Worship List App</Text>
        <Text style={[styles.footerText, { color: theme.text.disabled }]}>Tema Cuadrangular v2.0</Text>
      </View>

      {/* Modal de Edición de Perfil */}
      <Modal
        visible={showEditModal}
        animationType="fade"
        transparent
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.background.secondary }]}>
            <Text style={[styles.modalTitle, { color: theme.text.primary }]}>Editar Perfil</Text>
            
            <Text style={[styles.inputLabel, { color: theme.text.secondary }]}>Nombre de Usuario</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.background.card, borderColor: theme.background.card, color: theme.text.primary }]}
              placeholder="Ingresa tu nombre"
              placeholderTextColor={theme.text.disabled}
              value={editingName}
              onChangeText={setEditingName}
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel, { backgroundColor: theme.background.card }]}
                onPress={() => {
                  setEditingName(displayName);
                  setShowEditModal(false);
                }}
              >
                <Text style={[styles.modalButtonTextCancel, { color: theme.text.secondary }]}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonConfirm]}
                onPress={handleSaveProfile}
              >
                <Text style={styles.modalButtonText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <CustomAlert
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        buttons={alertState.buttons}
        icon={alertState.icon}
        onDismiss={hideAlert}
      />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: QuadrangularTheme.background.primary,
  },
  header: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: QuadrangularTheme.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.background.card,
  },
  avatarContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: QuadrangularTheme.purple,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarInitial: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#fff',
  },
  displayName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    marginBottom: 12,
  },
  editProfileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: QuadrangularTheme.background.card,
  },
  editProfileText: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.purple,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginBottom: 12,
  },
  sectionDescription: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    marginBottom: 12,
    lineHeight: 20,
  },
  connectionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
  },
  connectionIcon: {
    width: 56,
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  connectionInfo: {
    flex: 1,
  },
  connectionTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 4,
  },
  connectionSubtitle: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    marginBottom: 2,
  },
  connectionNote: {
    fontSize: 12,
    color: QuadrangularTheme.text.disabled,
    fontStyle: 'italic',
  },
  infoCard: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
  },
  infoText: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    lineHeight: 22,
  },
  infoTextBold: {
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    marginBottom: 10,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  featureInfo: {
    flex: 1,
    marginLeft: 14,
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 2,
  },
  featureText: {
    fontSize: 13,
    color: QuadrangularTheme.text.secondary,
    lineHeight: 18,
  },
  symbolCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  symbolIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 12,
  },
  symbolInfo: {
    flex: 1,
  },
  symbolTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 2,
  },
  symbolText: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    marginHorizontal: 16,
    marginVertical: 24,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: QuadrangularTheme.error,
    gap: 8,
  },
  signOutText: {
    fontSize: 16,
    fontWeight: '600',
    color: QuadrangularTheme.error,
  },
  footer: {
    alignItems: 'center',
    paddingBottom: 32,
    gap: 4,
  },
  footerText: {
    fontSize: 12,
    color: QuadrangularTheme.text.disabled,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginBottom: 20,
    textAlign: 'center',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.text.secondary,
    marginBottom: 8,
  },
  input: {
    backgroundColor: QuadrangularTheme.background.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: QuadrangularTheme.text.primary,
    fontSize: 16,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalButtonCancel: {
    backgroundColor: QuadrangularTheme.background.card,
  },
  modalButtonConfirm: {
    backgroundColor: QuadrangularTheme.purple,
  },
  modalButtonTextCancel: {
    fontSize: 15,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
  },
  modalButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
});
