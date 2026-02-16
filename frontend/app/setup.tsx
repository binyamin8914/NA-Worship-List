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
          <Ionicons name="arrow-back" size={24} color={QuadrangularTheme.dark.text.primary} />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>{Texts.setup.title}</Text>
          <Text style={styles.subtitle}>{Texts.setup.subtitle}</Text>
        </View>
      </View>

      {/* Bloque: Canciones Rápidas */}
      <View style={styles.compactSection}>
        <View style={styles.blockRow}>
          <View style={[styles.blockIndicator, { backgroundColor: BlockColors.rapidas }]} />
          <Text style={styles.blockTitle}>{Texts.setup.fastSongs}</Text>
        </View>
        <SegmentedControl
          options={[1, 2, 3, 4, 5]}
          value={fastSongs}
          onChange={setFastSongs}
          color={BlockColors.rapidas}
        />
      </View>

      {/* Bloque: Canciones Lentas */}
      <View style={styles.compactSection}>
        <View style={styles.blockRow}>
          <View style={[styles.blockIndicator, { backgroundColor: BlockColors.lentas }]} />
          <Text style={styles.blockTitle}>{Texts.setup.slowSongs}</Text>
        </View>
        <SegmentedControl
          options={[1, 2, 3, 4, 5]}
          value={slowSongs}
          onChange={setSlowSongs}
          color={BlockColors.lentas}
        />
      </View>

      {/* Bloque: Ofrenda */}
      <View style={styles.compactSection}>
        <View style={styles.blockRow}>
          <View style={[styles.blockIndicator, { backgroundColor: BlockColors.ofrenda }]} />
          <Text style={styles.blockTitle}>{Texts.setup.offering}</Text>
        </View>
        <SegmentedControl
          options={[0, 1, 2]}
          value={offering}
          onChange={setOffering}
          color={BlockColors.ofrenda}
        />
      </View>

      {/* Bloque: Canto Final */}
      <View style={styles.compactSection}>
        <View style={styles.blockRowSpaceBetween}>
          <View style={styles.blockRow}>
            <View style={[styles.blockIndicator, { backgroundColor: BlockColors.final }]} />
            <Text style={styles.blockTitle}>{Texts.setup.closingSong}</Text>
          </View>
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

      {/* Tema del Sermón */}
      <View style={styles.compactSection}>
        <Text style={[styles.blockTitle, { marginBottom: 10 }]}>{Texts.setup.theme}</Text>
        <View style={styles.inputContainer}>
          <Ionicons
            name="bulb-outline"
            size={18}
            color={QuadrangularTheme.dark.text.secondary}
            style={styles.inputIcon}
          />
          <TextInput
            style={styles.input}
            placeholder={Texts.setup.themePlaceholder}
            placeholderTextColor={QuadrangularTheme.dark.text.disabled}
            value={theme}
            onChangeText={setTheme}
          />
        </View>
      </View>

      {/* Preferencia de Tonalidad */}
      <View style={styles.compactSection}>
        <View style={styles.blockRowSpaceBetween}>
          <Text style={styles.blockTitle}>{Texts.setup.keyPreference}</Text>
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
          <View style={[styles.inputContainer, { marginTop: 10 }]}>
            <Ionicons
              name="musical-note"
              size={18}
              color={QuadrangularTheme.dark.text.secondary}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              placeholder={Texts.setup.keyPlaceholder}
              placeholderTextColor={QuadrangularTheme.dark.text.disabled}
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
  backButton: {
    marginBottom: 8,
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
  switch: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: QuadrangularTheme.dark.background.card,
    padding: 2,
    justifyContent: 'center',
  },
  switchActive: {
    justifyContent: 'flex-end',
  },
  switchThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: QuadrangularTheme.dark.text.disabled,
  },
  switchThumbActive: {
    backgroundColor: '#fff',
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
});