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
  const [fastSongs, setFastSongs] = useState(3);
  const [slowSongs, setSlowSongs] = useState(3);
  const [offering, setOffering] = useState(false);
  const [postPreaching, setPostPreaching] = useState(false);
  const [closingSong, setClosingSong] = useState(true);
  const [others, setOthers] = useState(false);
  const [othersCount, setOthersCount] = useState(3);
  const [othersReason, setOthersReason] = useState('');
  const [showOthersModal, setShowOthersModal] = useState(false);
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

    if (others && !othersReason.trim()) {
      showAlert(Texts.common.error, 'Por favor especifica el motivo del bloque "Otros"', [{ text: 'OK' }], 'alert-circle');
      return;
    }

    // Guardar configuración y navegar a la vista de bloques
    const config = {
      fastSongs,
      slowSongs,
      offering: offering ? 1 : 0,
      postPreaching: postPreaching ? 'true' : 'false',
      closingSong: closingSong ? 'true' : 'false',
      others: others ? 'true' : 'false',
      othersCount: others ? othersCount : 0,
      othersReason: others ? othersReason : '',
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
            onValueChange={setOthers}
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
                onChange={setOthersCount}
                color={QuadrangularTheme.yellow}
              />
            </View>
            <TouchableOpacity
              style={[styles.motivoButton, { backgroundColor: appTheme.background.secondary, borderColor: appTheme.background.card }]}
              onPress={() => setShowOthersModal(true)}
            >
              <Ionicons name="pencil-outline" size={18} color={appTheme.text.secondary} />
              <Text style={[styles.motivoButtonText, { color: othersReason ? appTheme.text.primary : appTheme.text.disabled }]}>
                {othersReason || 'Motivo: Ej: "Especial", "Presentación de bebés", etc.'}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={appTheme.text.secondary} />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Bloque: Canciones Rápidas */}
      <View style={[styles.compactSection, { borderBottomColor: appTheme.background.card }]}>
        <View style={styles.blockRow}>
          <View style={[styles.blockIndicator, { backgroundColor: BlockColors.rapidas }]} />
          <Text style={[styles.blockTitle, { color: appTheme.text.primary }]}>{Texts.setup.fastSongs}</Text>
        </View>
        <SegmentedControl
          options={[1, 2, 3, 4, 5]}
          value={fastSongs}
          onChange={setFastSongs}
          color={BlockColors.rapidas}
        />
      </View>

      {/* Bloque: Canciones Lentas */}
      <View style={[styles.compactSection, { borderBottomColor: appTheme.background.card }]}>
        <View style={styles.blockRow}>
          <View style={[styles.blockIndicator, { backgroundColor: BlockColors.lentas }]} />
          <Text style={[styles.blockTitle, { color: appTheme.text.primary }]}>{Texts.setup.slowSongs}</Text>
        </View>
        <SegmentedControl
          options={[1, 2, 3, 4, 5]}
          value={slowSongs}
          onChange={setSlowSongs}
          color={BlockColors.lentas}
        />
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
                    Motivo del Bloque Especial
                  </Text>
                  <TouchableOpacity onPress={() => setShowOthersModal(false)}>
                    <Ionicons name="close" size={28} color={appTheme.text.secondary} />
                  </TouchableOpacity>
                </View>

                <Text style={[styles.modalSubtitle, { color: appTheme.text.secondary }]}>
                  Describe el propósito de este bloque especial
                </Text>

                <TextInput
                  style={[styles.modalInput, {
                    backgroundColor: appTheme.background.secondary,
                    color: appTheme.text.primary,
                    borderColor: appTheme.background.card,
                  }]}
                  placeholder='Ej: "Especial de Navidad", "Presentación de bebés", etc.'
                  placeholderTextColor={appTheme.text.disabled}
                  value={othersReason}
                  onChangeText={setOthersReason}
                  multiline
                  numberOfLines={3}
                  maxLength={100}
                  autoFocus
                />

                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: QuadrangularTheme.yellow }]}
                  onPress={() => setShowOthersModal(false)}
                >
                  <Text style={styles.modalButtonText}>Confirmar</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </KeyboardAvoidingView>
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
});