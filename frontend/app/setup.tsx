import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, Texts, BlockColors } from '../constants/theme';

// Componente de Control Segmentado reutilizable
interface SegmentedControlProps {
  options: number[];
  value: number;
  onChange: (value: number) => void;
  color: string;
}

const SegmentedControl: React.FC<SegmentedControlProps> = ({ options, value, onChange, color }) => (
  <View style={segmentStyles.container}>
    {options.map((option, index) => (
      <TouchableOpacity
        key={option}
        style={[
          segmentStyles.segment,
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
            value === option && segmentStyles.segmentTextActive,
          ]}
        >
          {option}
        </Text>
      </TouchableOpacity>
    ))}
  </View>
);

const segmentStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: QuadrangularTheme.dark.background.card,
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
    borderRightColor: QuadrangularTheme.dark.background.secondary,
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
    color: QuadrangularTheme.dark.text.secondary,
  },
  segmentTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

export default function SetupScreen() {
  const [fastSongs, setFastSongs] = useState(3);
  const [slowSongs, setSlowSongs] = useState(3);
  const [offering, setOffering] = useState(1);
  const [closingSong, setClosingSong] = useState(true);
  const [theme, setTheme] = useState('');
  const [keyPreference, setKeyPreference] = useState('');
  const [skipKey, setSkipKey] = useState(true);
  const router = useRouter();

  const handleContinue = () => {
    if (!theme.trim()) {
      Alert.alert(Texts.common.error, 'Por favor ingresa el tema del sermón');
      return;
    }

    // TODO: Guardar configuración y navegar a la vista de bloques
    const config = {
      fastSongs,
      slowSongs,
      offering,
      closingSong,
      theme,
      keyPreference: skipKey ? null : keyPreference,
    };

    console.log('✅ Configuración creada:', config);
    // Navegar a la vista de setlist con la configuración
    router.push({
      pathname: '/setlist/new',
      params: config,
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={QuadrangularTheme.text.primary} />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>{Texts.setup.title}</Text>
          <Text style={styles.subtitle}>{Texts.setup.subtitle}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{Texts.setup.fastSongs}</Text>
        <View style={[styles.sliderContainer, { borderColor: BlockColors.rapidas }]}>
          <Text style={[styles.sliderValue, { color: BlockColors.rapidas }]}>
            {fastSongs}
          </Text>
          <Slider
            style={styles.slider}
            minimumValue={1}
            maximumValue={5}
            step={1}
            value={fastSongs}
            onValueChange={setFastSongs}
            minimumTrackTintColor={BlockColors.rapidas}
            maximumTrackTintColor={QuadrangularTheme.background.card}
            thumbTintColor={BlockColors.rapidas}
          />
          <Text style={styles.sliderLabel}>{Texts.setup.songs}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{Texts.setup.slowSongs}</Text>
        <View style={[styles.sliderContainer, { borderColor: BlockColors.lentas }]}>
          <Text style={[styles.sliderValue, { color: BlockColors.lentas }]}>
            {slowSongs}
          </Text>
          <Slider
            style={styles.slider}
            minimumValue={1}
            maximumValue={5}
            step={1}
            value={slowSongs}
            onValueChange={setSlowSongs}
            minimumTrackTintColor={BlockColors.lentas}
            maximumTrackTintColor={QuadrangularTheme.background.card}
            thumbTintColor={BlockColors.lentas}
          />
          <Text style={styles.sliderLabel}>{Texts.setup.songs}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{Texts.setup.offering}</Text>
        <View style={styles.toggleRow}>
          {[0, 1, 2].map((value) => (
            <TouchableOpacity
              key={value}
              style={[
                styles.toggleButton,
                offering === value && styles.toggleButtonActive,
                offering === value && { backgroundColor: BlockColors.ofrenda },
              ]}
              onPress={() => setOffering(value)}
            >
              <Text
                style={[
                  styles.toggleButtonText,
                  offering === value && styles.toggleButtonTextActive,
                ]}
              >
                {value}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.toggleRowSpaceBetween}>
          <Text style={styles.sectionTitle}>{Texts.setup.closingSong}</Text>
          <TouchableOpacity
            style={[
              styles.switch,
              closingSong && styles.switchActive,
              closingSong && { backgroundColor: BlockColors.final },
            ]}
            onPress={() => setClosingSong(!closingSong)}
          >
            <View
              style={[
                styles.switchThumb,
                closingSong && styles.switchThumbActive,
              ]}
            />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{Texts.setup.theme}</Text>
        <View style={styles.inputContainer}>
          <Ionicons
            name="bulb-outline"
            size={20}
            color={QuadrangularTheme.text.secondary}
            style={styles.inputIcon}
          />
          <TextInput
            style={styles.input}
            placeholder={Texts.setup.themePlaceholder}
            placeholderTextColor={QuadrangularTheme.text.disabled}
            value={theme}
            onChangeText={setTheme}
          />
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.toggleRowSpaceBetween}>
          <Text style={styles.sectionTitle}>{Texts.setup.keyPreference}</Text>
          <TouchableOpacity
            style={[
              styles.switch,
              !skipKey && styles.switchActive,
              !skipKey && { backgroundColor: QuadrangularTheme.purple },
            ]}
            onPress={() => setSkipKey(!skipKey)}
          >
            <View
              style={[
                styles.switchThumb,
                !skipKey && styles.switchThumbActive,
              ]}
            />
          </TouchableOpacity>
        </View>
        {!skipKey && (
          <View style={styles.inputContainer}>
            <Ionicons
              name="musical-note"
              size={20}
              color={QuadrangularTheme.text.secondary}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              placeholder={Texts.setup.keyPlaceholder}
              placeholderTextColor={QuadrangularTheme.text.disabled}
              value={keyPreference}
              onChangeText={setKeyPreference}
            />
          </View>
        )}
        {skipKey && (
          <Text style={styles.helperText}>{Texts.setup.skipKey}</Text>
        )}
      </View>

      <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
        <Text style={styles.continueButtonText}>{Texts.setup.continue}</Text>
        <Ionicons name="arrow-forward" size={20} color="#fff" />
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: QuadrangularTheme.background.primary,
  },
  content: {
    paddingBottom: 32,
  },
  header: {
    padding: 16,
    backgroundColor: QuadrangularTheme.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.background.card,
  },
  backButton: {
    marginBottom: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
  },
  section: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.background.card,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 12,
  },
  sliderContainer: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
  },
  sliderValue: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderLabel: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
    textAlign: 'center',
    marginTop: 4,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 12,
  },
  toggleRowSpaceBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toggleButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: QuadrangularTheme.background.secondary,
    borderWidth: 2,
    borderColor: QuadrangularTheme.background.card,
    alignItems: 'center',
  },
  toggleButtonActive: {
    borderColor: 'transparent',
  },
  toggleButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: QuadrangularTheme.text.secondary,
  },
  toggleButtonTextActive: {
    color: '#fff',
  },
  switch: {
    width: 60,
    height: 32,
    borderRadius: 16,
    backgroundColor: QuadrangularTheme.background.card,
    padding: 2,
    justifyContent: 'center',
  },
  switchActive: {
    justifyContent: 'flex-end',
  },
  switchThumb: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: QuadrangularTheme.text.disabled,
  },
  switchThumbActive: {
    backgroundColor: '#fff',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    paddingHorizontal: 16,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    height: 56,
    color: QuadrangularTheme.text.primary,
    fontSize: 16,
  },
  helperText: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
    marginTop: 8,
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QuadrangularTheme.purple,
    margin: 16,
    padding: 18,
    borderRadius: 12,
    gap: 8,
  },
  continueButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});