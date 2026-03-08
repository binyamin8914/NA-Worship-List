import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  useColorScheme,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, Texts, getTheme } from '../../constants/theme';
import { CustomAlert, useCustomAlert } from '../../components/CustomAlert';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const router = useRouter();
  const { alertState, showAlert, hideAlert } = useCustomAlert();
  const colorScheme = useColorScheme();
  const theme = getTheme(colorScheme === 'dark');

  const handleLogin = async () => {
    if (!email || !password) {
      showAlert(Texts.common.error, 'Por favor completa todos los campos', [{ text: 'OK' }], 'alert-circle');
      return;
    }

    console.log('📝 Intento de inicio de sesión');
    setLoading(true);
    try {
      await signIn(email, password);
      console.log('✅ Inicio de sesión exitoso');
      router.replace('/(tabs)/planner');
    } catch (error: any) {
      console.error('❌ Error de inicio de sesión:', error);
      showAlert('Error de Inicio de Sesión', error.message, [{ text: 'OK' }], 'alert-circle');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background.primary }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.logoContainer}>
            {/* Temporalmente usa ícono hasta que subas logo.png */}
            <Ionicons name="musical-notes" size={64} color={QuadrangularTheme.purple} />
            {/* Una vez subas logo.png, descomenta esto y comenta el ícono arriba:
            <Image 
              source={require('../../assets/images/logo.png')} 
              style={styles.logo}
              resizeMode="contain"
            />
            */}
            </View>
            <Text style={[styles.title, { color: theme.text.primary }]}>Worship List</Text>
            <Text style={[styles.subtitle, { color: theme.text.secondary }]}>{Texts.auth.signInToContinue}</Text>
          </View>

          <View style={styles.form}>
            <View style={[styles.inputContainer, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}
            >
            <Ionicons name="mail-outline" size={20} color={theme.text.secondary} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: theme.text.primary }]}
              placeholder={Texts.auth.email}
              placeholderTextColor={theme.text.disabled}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            </View>

            <View style={[styles.inputContainer, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}
            >
            <Ionicons name="lock-closed-outline" size={20} color={theme.text.secondary} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: theme.text.primary }]}
              placeholder={Texts.auth.password}
              placeholderTextColor={theme.text.disabled}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
            />
            </View>

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleLogin}
              disabled={loading}
            >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>{Texts.auth.signIn}</Text>
              )}
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={[styles.footerText, { color: theme.text.secondary }]}>{Texts.auth.dontHaveAccount} </Text>
              <TouchableOpacity onPress={() => router.push('/auth/signup')}>
                <Text style={styles.linkText}>{Texts.auth.signUp}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <CustomAlert
          visible={alertState.visible}
          title={alertState.title}
          message={alertState.message}
          buttons={alertState.buttons}
          icon={alertState.icon}
          onDismiss={hideAlert}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 48,
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 3,
    borderColor: QuadrangularTheme.purple,
    overflow: 'hidden',
  },
  logo: {
    width: 100,
    height: 100,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 16,
    marginTop: 8,
  },
  form: {
    gap: 16,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    height: 56,
    fontSize: 16,
  },
  button: {
    backgroundColor: QuadrangularTheme.purple,
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
  },
  footerText: {
    fontSize: 14,
  },
  linkText: {
    color: QuadrangularTheme.purple,
    fontSize: 14,
    fontWeight: '600',
  },
});