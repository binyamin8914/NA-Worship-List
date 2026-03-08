import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  useColorScheme,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, Texts, BlockColors, getTheme } from '../constants/theme';
import { CustomAlert, useCustomAlert } from '../components/CustomAlert';

// Componente de Control Segmentado reutilizable
interface SegmentedControlProps {
  options: number[];
  value: number;
  onChange: (value: number) => void;
  color: string;
}

const SegmentedControl: React.FC<SegmentedControlProps> = ({ options, value, onChange, color }) => {
  const colorScheme = useColorScheme();
  const currentTheme = getTheme(colorScheme === 'dark');
  
  return (
    <View style={segmentStyles.container}>
      {options.map((option, index) => (
        <TouchableOpacity
          key={option}
          style={[
            segmentStyles.segment,
            { backgroundColor: currentTheme.background.secondary, borderColor: currentTheme.background.card },
            index === 0 && segmentStyles.segmentFirst,
            index === options.length - 1 && segmentStyles.segmentLast,
            value === option && { backgroundColor: color },
          ]}
          onPress={() => onChange(option)}
          activeOpacity={0.7}
        >
          <Text
            style={[
              segmentStyles.segmentText,
              { color: currentTheme.text.secondary },
              value === option && segmentStyles.segmentTextActive,
            ]}
          >
            {option}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const segmentStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: 8,
    overflow: 'hidden',
  },
  segment: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
  },
  segmentFirst: {
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
  },
  segmentLast: {
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    borderRightWidth: 0,
  },
  segmentText: {
    fontSize: 15,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

export default function SetupScreen() {
  const params = useLocalSearchParams();
  // Estados para activar/desactivar bloques principales
  const [enableFastSongs, setEnableFastSongs] = useState(true);
  const [enableSlowSongs, setEnableSlowSongs] = useState(true);
  // Estados de configuración
  const [fastSongs, setFastSongs] = useState(3);
  const [slowSongs, setSlowSongs] = useState(3);
  const [offering, setOffering] = useState(false);
  const [postPreaching, setPostPreaching] = useState(false);
  const [closingSong, setClosingSong] = useState(true);
  const [others, setOthers] = useState(false);
  const [othersCount, setOthersCount] = useState(3);
  const [othersReason, setOthersReason] = useState('');
  const [showOthersModal, setShowOthersModal] = useState(false);
  const [showReasonTypeModal, setShowReasonTypeModal] = useState(false);
  const [isIndividualMode, setIsIndividualMode] = useState(false);
  const [individualReasons, setIndividualReasons] = useState<string[]>([]);
  const [blockGeneralName, setBlockGeneralName] = useState('');
  const [theme, setTheme] = useState((params.theme as string) || '');
  const router = useRouter();
  const { alertState, showAlert, hideAlert } = useCustomAlert();
  const colorScheme = useColorScheme();
  const appTheme = getTheme(colorScheme === 'dark');

  const handleContinue = () => {
    if (!theme.trim()) {
      showAlert(Texts.common.error, 'Por favor ingresa el tema del sermón', [{ text: 'OK' }], 'alert-circle');
      return;
    }

    if (others && !isIndividualMode && !othersReason.trim()) {
      showAlert(Texts.common.error, 'Por favor especifica el motivo del bloque "Otros"', [{ text: 'OK' }], 'alert-circle');
      return;
    }

    if (others && isIndividualMode) {
      if (!blockGeneralName.trim()) {
        showAlert(Texts.common.error, 'Por favor especifica el nombre general del bloque', [{ text: 'OK' }], 'alert-circle');
        return;
      }
      const emptyReasons = individualReasons.filter(r => !r || !r.trim());
      if (emptyReasons.length > 0 || individualReasons.length === 0) {
        showAlert(Texts.common.error, 'Por favor completa todos los motivos de las canciones especiales en el formulario', [{ text: 'OK' }], 'alert-circle');
        return;
      }
    }

    // Guardar configuración y navegar a la vista de bloques
    const config = {
      fastSongs: enableFastSongs ? fastSongs : 0,
      slowSongs: enableSlowSongs ? slowSongs : 0,
      offering: offering ? 1 : 0,
      postPreaching: postPreaching ? 'true' : 'false',
      closingSong: closingSong ? 'true' : 'false',
      others: others ? 'true' : 'false',
      othersCount: others ? othersCount : 0,
      othersReason: others ? (isIndividualMode ? '' : othersReason) : '',
      useIndividualReasons: others && isIndividualMode ? 'true' : 'false',
      blockGeneralName: others && isIndividualMode ? blockGeneralName : '',
      individualReasons: others && isIndividualMode ? JSON.stringify(individualReasons) : '',
      theme,
      // Pasar canción preseleccionada si existe
      ...(params.preselectedSong && { preselectedSong: params.preselectedSong }),
      ...(params.preselectedBlock && { preselectedBlock: params.preselectedBlock }),
    };

    console.log('✅ Configuración creada:', config);
    // Navegar a la vista de setlist con la configuración
    router.push({
      pathname: '/setlist/new',
      params: config,
    });
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: appTheme.background.primary }]} contentContainerStyle={styles.content}>
      <View style={[styles.header, { backgroundColor: appTheme.background.secondary, borderBottomColor: appTheme.background.card }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={appTheme.text.primary} />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={[styles.title, { color: appTheme.text.primary }]}>{Texts.setup.title}</Text>
            <Text style={[styles.subtitle, { color: appTheme.text.secondary }]}>{Texts.setup.subtitle}</Text>
          </View>
        </View>
      </View>

      {/* Tema del Sermón */}
      <View style={[styles.compactSection, { borderBottomColor: appTheme.background.card }]}>
        <Text style={[styles.blockTitle, { marginBottom: 10, color: appTheme.text.primary }]}>{Texts.setup.theme}</Text>
        <View style={[styles.inputContainer, { backgroundColor: appTheme.background.secondary, borderColor: appTheme.background.card }]}>
          <Ionicons
            name="bulb-outline"
            size={18}
            color={appTheme.text.secondary}
            style={styles.inputIcon}
          />
          <TextInput
            style={[styles.input, { color: appTheme.text.primary }]}
            placeholder={Texts.setup.themePlaceholder}
            placeholderTextColor={appTheme.text.disabled}
            value={theme}
            onChangeText={setTheme}
          />
        </View>
      </View>

      {/* Bloque: Otros */}
      <View style={[styles.compactSection, { borderBottomColor: appTheme.background.card }]}>
        <View style={styles.blockRowSpaceBetween}>
          <View style={styles.blockRow}>
            <View style={[styles.blockIndicator, { backgroundColor: QuadrangularTheme.yellow }]} />
            <Text style={[styles.blockTitle, { color: appTheme.text.primary }]}>Otros (Especial)</Text>
          </View>
          <Switch
            value={others}
            onValueChange={(value) => {
              setOthers(value);
              // Si se desactiva, resetear todos los estados relacionados
              if (!value) {
                setOthersReason('');
                setIsIndividualMode(false);
                setIndividualReasons([]);
                setBlockGeneralName('');
              }
            }}
            trackColor={{ false: appTheme.background.card, true: QuadrangularTheme.yellow }}
            thumbColor={others ? '#fff' : appTheme.text.disabled}
            ios_backgroundColor={appTheme.background.card}
          />
        </View>
        {others && (
          <View style={{ marginTop: 10, gap: 10 }}>
            <View>
              <Text style={[styles.blockTitle, { fontSize: 13, marginBottom: 8, color: appTheme.text.primary }]}>Cantidad de canciones</Text>
              <SegmentedControl
                options={[1, 2, 3, 4, 5]}
                value={othersCount}
                onChange={(newCount) => {
                  setOthersCount(newCount);
                  // Si cambia a 1, resetear modo individual
                  if (newCount === 1 && isIndividualMode) {
                    setIsIndividualMode(false);
                    setIndividualReasons([]);
                    setBlockGeneralName('');
                  }
                  // Si cambia de cantidad en modo individual, ajustar array
                  if (isIndividualMode && newCount > 1) {
                    const currentReasons = [...individualReasons];
                    // Si aumenta, agregar espacios vacíos
                    while (currentReasons.length < newCount) {
                      currentReasons.push('');
                    }
                    // Si disminuye, cortar el array
                    if (currentReasons.length > newCount) {
                      currentReasons.length = newCount;
                    }
                    setIndividualReasons(currentReasons);
                  }
                }}
                color={QuadrangularTheme.yellow}
              />
            </View>
            <TouchableOpacity
              style={[styles.motivoButton, { backgroundColor: appTheme.background.secondary, borderColor: appTheme.background.card }]}
              onPress={() => {
                // Si hay más de 1 canción, mostrar pregunta primero
                if (othersCount > 1) {
                  setShowReasonTypeModal(true);
                } else {
                  // Si solo hay 1 canción, ir directo al modal de motivo
                  setShowOthersModal(true);
                }
              }}
            >
              <Ionicons name="pencil-outline" size={18} color={appTheme.text.secondary} />
              <Text style={[styles.motivoButtonText, { color: (isIndividualMode ? blockGeneralName : othersReason) ? appTheme.text.primary : appTheme.text.disabled }]}>
                {isIndividualMode 
                  ? (blockGeneralName || 'Nombre del Bloque: Ej: "Especiales", "Ministerio Jóvenes", etc.')
                  : (othersReason || 'Motivo: Ej: "Especial Hermano Juan", "Ministerio Niños", etc.')
                }
              </Text>
              <Ionicons name="chevron-forward" size={18} color={appTheme.text.secondary} />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Bloque: Canciones Rápidas */}
      <View style={[styles.compactSection, { borderBottomColor: appTheme.background.card }]}>
        <View style={styles.blockRowSpaceBetween}>
          <View style={styles.blockRow}>
            <View style={[styles.blockIndicator, { backgroundColor: BlockColors.rapidas }]} />
            <Text style={[styles.blockTitle, { color: appTheme.text.primary }]}>{Texts.setup.fastSongs}</Text>
          </View>
          <Switch
            value={enableFastSongs}
            onValueChange={setEnableFastSongs}
            trackColor={{ false: appTheme.background.card, true: BlockColors.rapidas }}
            thumbColor={enableFastSongs ? '#fff' : appTheme.text.disabled}
            ios_backgroundColor={appTheme.background.card}
          />
        </View>
        {enableFastSongs && (
          <SegmentedControl
            options={[1, 2, 3, 4, 5]}
            value={fastSongs}
            onChange={setFastSongs}
            color={BlockColors.rapidas}
          />
        )}
      </View>

      {/* Bloque: Canciones Lentas */}
      <View style={[styles.compactSection, { borderBottomColor: appTheme.background.card }]}>
        <View style={styles.blockRowSpaceBetween}>
          <View style={styles.blockRow}>
            <View style={[styles.blockIndicator, { backgroundColor: BlockColors.lentas }]} />
            <Text style={[styles.blockTitle, { color: appTheme.text.primary }]}>{Texts.setup.slowSongs}</Text>
          </View>
          <Switch
            value={enableSlowSongs}
            onValueChange={setEnableSlowSongs}
            trackColor={{ false: appTheme.background.card, true: BlockColors.lentas }}
            thumbColor={enableSlowSongs ? '#fff' : appTheme.text.disabled}
            ios_backgroundColor={appTheme.background.card}
          />
        </View>
        {enableSlowSongs && (
          <SegmentedControl
            options={[1, 2, 3, 4, 5]}
            value={slowSongs}
            onChange={setSlowSongs}
            color={BlockColors.lentas}
          />
        )}
      </View>

      {/* Bloque: Ofrenda */}
      <View style={[styles.compactSection, { borderBottomColor: appTheme.background.card }]}>
        <View style={styles.blockRowSpaceBetween}>
          <View style={styles.blockRow}>
            <View style={[styles.blockIndicator, { backgroundColor: BlockColors.ofrenda }]} />
            <Text style={[styles.blockTitle, { color: appTheme.text.primary }]}>{Texts.setup.offering}</Text>
          </View>
          <Switch
            value={offering}
            onValueChange={setOffering}
            trackColor={{ false: appTheme.background.card, true: BlockColors.ofrenda }}
            thumbColor={offering ? '#fff' : appTheme.text.disabled}
            ios_backgroundColor={appTheme.background.card}
          />
        </View>
      </View>

      {/* Bloque: Post Predicación */}
      <View style={[styles.compactSection, { borderBottomColor: appTheme.background.card }]}>
        <View style={styles.blockRowSpaceBetween}>
          <View style={styles.blockRow}>
            <View style={[styles.blockIndicator, { backgroundColor: QuadrangularTheme.blue }]} />
            <Text style={[styles.blockTitle, { color: appTheme.text.primary }]}>Post Predicación</Text>
          </View>
          <Switch
            value={postPreaching}
            onValueChange={setPostPreaching}
            trackColor={{ false: appTheme.background.card, true: QuadrangularTheme.blue }}
            thumbColor={postPreaching ? '#fff' : appTheme.text.disabled}
            ios_backgroundColor={appTheme.background.card}
          />
        </View>
      </View>

      {/* Bloque: Canto Final */}
      <View style={[styles.compactSection, { borderBottomColor: appTheme.background.card }]}>
        <View style={styles.blockRowSpaceBetween}>
          <View style={styles.blockRow}>
            <View style={[styles.blockIndicator, { backgroundColor: BlockColors.final }]} />
            <Text style={[styles.blockTitle, { color: appTheme.text.primary }]}>{Texts.setup.closingSong}</Text>
          </View>
          <Switch
            value={closingSong}
            onValueChange={setClosingSong}
            trackColor={{ false: appTheme.background.card, true: BlockColors.final }}
            thumbColor={closingSong ? '#fff' : appTheme.text.disabled}
            ios_backgroundColor={appTheme.background.card}
          />
        </View>
      </View>


      <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
        <Text style={styles.continueButtonText}>{Texts.setup.continue}</Text>
        <Ionicons name="arrow-forward" size={20} color="#fff" />
      </TouchableOpacity>

      <CustomAlert
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        buttons={alertState.buttons}
        icon={alertState.icon}
        onDismiss={hideAlert}
      />

      {/* Modal para ingresar motivo de "Otros" */}
      <Modal
        visible={showOthersModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowOthersModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={styles.modalOverlay}
            onPress={() => setShowOthersModal(false)}
          >
            <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
              <View style={[styles.modalContent, { backgroundColor: appTheme.background.card }]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: appTheme.text.primary }]}>
                    {isIndividualMode ? 'Configurar Canciones Especiales' : 'Motivo del Bloque Especial'}
                  </Text>
                  <TouchableOpacity onPress={() => {
                    setShowOthersModal(false);
                    if (isIndividualMode) {
                      // Reset individual mode if canceling
                      setIsIndividualMode(false);
                      setIndividualReasons([]);
                      setBlockGeneralName('');
                    }
                  }}>
                    <Ionicons name="close" size={28} color={appTheme.text.secondary} />
                  </TouchableOpacity>
                </View>

                {!isIndividualMode ? (
                  <>
                    <Text style={[styles.modalSubtitle, { color: appTheme.text.secondary }]}>
                      Describe el propósito de este bloque especial
                    </Text>

                    <TextInput
                      style={[styles.modalInput, {
                        backgroundColor: appTheme.background.secondary,
                        color: appTheme.text.primary,
                        borderColor: appTheme.background.card,
                      }]}
                      placeholder='Ej: "Especial Hermano Juan", "Ministerio Niños", etc.'
                      placeholderTextColor={appTheme.text.disabled}
                      value={othersReason}
                      onChangeText={setOthersReason}
                      multiline
                      numberOfLines={3}
                      maxLength={100}
                      autoFocus
                    />
                  </>
                ) : (
                  <ScrollView 
                    style={{ maxHeight: 400 }}
                    showsVerticalScrollIndicator={true}
                  >
                    <Text style={[styles.modalSubtitle, { color: appTheme.text.secondary }]}>
                      Configura el nombre del bloque y el motivo de cada canción
                    </Text>

                    <Text style={[styles.inputLabel, { color: appTheme.text.primary, marginTop: 16 }]}>
                      Nombre General del Bloque:
                    </Text>
                    <TextInput
                      style={[styles.modalInput, {
                        backgroundColor: appTheme.background.secondary,
                        color: appTheme.text.primary,
                        borderColor: appTheme.background.card,
                        marginTop: 4,
                        minHeight: 50,
                      }]}
                      placeholder='Ej: "Especiales", "Ministerio", "Invitados"'
                      placeholderTextColor={appTheme.text.disabled}
                      value={blockGeneralName}
                      onChangeText={setBlockGeneralName}
                      maxLength={50}
                      autoFocus
                    />

                    {Array.from({ length: othersCount }, (_, index) => (
                      <View key={index}>
                        <Text style={[styles.inputLabel, { color: appTheme.text.primary, marginTop: 16 }]}>
                          Motivo Canción {index + 1}:
                        </Text>
                        <TextInput
                          style={[styles.modalInput, {
                            backgroundColor: appTheme.background.secondary,
                            color: appTheme.text.primary,
                            borderColor: appTheme.background.card,
                            marginTop: 4,
                            minHeight: 50,
                          }]}
                          placeholder={`Ej: "Especial Hermana Ana", "Ministerio Jóvenes"`}
                          placeholderTextColor={appTheme.text.disabled}
                          value={individualReasons[index] || ''}
                          onChangeText={(text) => {
                            const newReasons = [...individualReasons];
                            newReasons[index] = text;
                            setIndividualReasons(newReasons);
                          }}
                          maxLength={100}
                        />
                      </View>
                    ))}
                  </ScrollView>
                )}

                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: QuadrangularTheme.yellow }]}
                  onPress={() => {
                    if (isIndividualMode) {
                      // Validar que estén completos
                      if (!blockGeneralName.trim()) {
                        showAlert(Texts.common.error, 'Por favor ingresa el nombre general del bloque', [{ text: 'OK' }], 'alert-circle');
                        return;
                      }
                      const emptyReasons = individualReasons.filter(r => !r || !r.trim());
                      if (emptyReasons.length > 0) {
                        showAlert(Texts.common.error, 'Por favor completa todos los campos de motivos', [{ text: 'OK' }], 'alert-circle');
                        return;
                      }
                      setShowOthersModal(false);
                    } else {
                      // En modo normal simplemente cerrar
                      setShowOthersModal(false);
                    }
                  }}
                >
                  <Text style={styles.modalButtonText}>Confirmar</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal para elegir tipo de motivo (mismo para todas o individual) */}
      <Modal
        visible={showReasonTypeModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowReasonTypeModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowReasonTypeModal(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Configuración de Motivos</Text>
              <Text style={styles.modalSubtitle}>
                ¿Desea que todas las canciones tengan el mismo motivo o asignar motivos distintos?
              </Text>

              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: QuadrangularTheme.yellow, marginTop: 20 }]}
                onPress={() => {
                  // Desactivar modo individual
                  setIsIndividualMode(false);
                  setIndividualReasons([]);
                  setBlockGeneralName('');
                  setShowReasonTypeModal(false);
                  // Abrir modal normal para ingresar motivo
                  setTimeout(() => setShowOthersModal(true), 300);
                }}
              >
                <Text style={styles.modalButtonText}>Mismo Motivo para todas</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: QuadrangularTheme.green, marginTop: 12 }]}
                onPress={() => {
                  setShowReasonTypeModal(false);
                  // Activar modo individual e inicializar array de motivos
                  setIsIndividualMode(true);
                  setIndividualReasons(Array(othersCount).fill(''));
                  // Re-abrir modal de Otros en modo individual
                  setTimeout(() => setShowOthersModal(true), 300);
                }}
              >
                <Text style={styles.modalButtonText}>Motivos Distintos</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: QuadrangularTheme.dark.background.card, marginTop: 12 }]}
                onPress={() => setShowReasonTypeModal(false)}
              >
                <Text style={[styles.modalButtonText, { color: QuadrangularTheme.dark.text.secondary }]}>
                  Cancelar
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: QuadrangularTheme.dark.background.primary,
  },
  content: {
    paddingBottom: 24,
  },
  header: {
    padding: 16,
    paddingBottom: 12,
    backgroundColor: QuadrangularTheme.dark.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.dark.background.card,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    padding: 4,
  },
  headerTextContainer: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: QuadrangularTheme.dark.text.primary,
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 13,
    color: QuadrangularTheme.dark.text.secondary,
  },
  compactSection: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.dark.background.card,
  },
  blockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  blockRowSpaceBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  blockIndicator: {
    width: 4,
    height: 20,
    borderRadius: 2,
    marginRight: 10,
  },
  blockTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: QuadrangularTheme.dark.text.primary,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.dark.background.secondary,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: QuadrangularTheme.dark.background.card,
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: 44,
    color: QuadrangularTheme.dark.text.primary,
    fontSize: 15,
  },
  helperText: {
    fontSize: 12,
    color: QuadrangularTheme.dark.text.secondary,
    marginTop: 6,
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QuadrangularTheme.purple,
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  continueButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  motivoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.dark.background.secondary,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: QuadrangularTheme.dark.background.card,
    paddingHorizontal: 12,
    paddingVertical: 14,
    gap: 10,
  },
  motivoButtonText: {
    flex: 1,
    fontSize: 15,
    color: QuadrangularTheme.dark.text.disabled,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: QuadrangularTheme.dark.background.card,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: QuadrangularTheme.dark.text.primary,
  },
  modalSubtitle: {
    fontSize: 14,
    color: QuadrangularTheme.dark.text.secondary,
    marginBottom: 16,
  },
  modalInput: {
    backgroundColor: QuadrangularTheme.dark.background.secondary,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: QuadrangularTheme.dark.background.card,
    padding: 14,
    fontSize: 15,
    color: QuadrangularTheme.dark.text.primary,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  modalButton: {
    backgroundColor: QuadrangularTheme.yellow,
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
});