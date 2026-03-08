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
  useColorScheme,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { CustomAlert, useCustomAlert } from '../../components/CustomAlert';
import { QuadrangularTheme, getTheme } from '../../constants/theme';

export default function SignupScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { signUp } = useAuth();
  const router = useRouter();
  const { alertState, showAlert, hideAlert } = useCustomAlert();
  const colorScheme = useColorScheme();
  const theme = getTheme(colorScheme === 'dark');

  const handleSignup = async () => {
    console.log('📝 Sign up button pressed');
    console.log('Email:', email);
    console.log('Password length:', password.length);
    
    if (!email || !password || !confirmPassword) {
      console.log('❌ Validation failed: Missing fields');
      showAlert('Error', 'Please fill in all fields', [{ text: 'OK' }], 'alert-circle');
      return;
    }

    if (password !== confirmPassword) {
      console.log('❌ Validation failed: Passwords do not match');
      showAlert('Error', 'Passwords do not match', [{ text: 'OK' }], 'alert-circle');
      return;
    }

    if (password.length < 6) {
      console.log('❌ Validation failed: Password too short');
      showAlert('Error', 'Password must be at least 6 characters', [{ text: 'OK' }], 'alert-circle');
      return;
    }

    console.log('✅ Validation passed, attempting sign up...');
    setLoading(true);
    
    try {
      await signUp(email, password);
      console.log('✅ Sign up successful, navigating to library');
      showAlert('Success', 'Account created successfully!', [{
        text: 'OK',
        onPress: () => router.replace('/(tabs)/library')
      }], 'checkmark-circle');
    } catch (error: any) {
      console.error('❌ Sign up failed:', error);
      showAlert('Signup Failed', error.message || 'An unknown error occurred', [{ text: 'OK' }], 'alert-circle');
    } finally {
      setLoading(false);
      console.log('🔄 Loading state reset');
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
            <Ionicons name="musical-notes" size={64} color={QuadrangularTheme.purple} />
            <Text style={[styles.title, { color: theme.text.primary }]}>Create Account</Text>
            <Text style={[styles.subtitle, { color: theme.text.secondary }]}>Join Worship Architect</Text>
          </View>

          <View style={styles.form}>
            <View style={[styles.inputContainer, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}>
            <Ionicons name="mail-outline" size={20} color={theme.text.secondary} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: theme.text.primary }]}
              placeholder="Email"
              placeholderTextColor={theme.text.disabled}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <View style={[styles.inputContainer, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}>
            <Ionicons name="lock-closed-outline" size={20} color={theme.text.secondary} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: theme.text.primary }]}
              placeholder="Password (min 6 characters)"
              placeholderTextColor={theme.text.disabled}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
            />
          </View>

          <View style={[styles.inputContainer, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}>
            <Ionicons name="lock-closed-outline" size={20} color={theme.text.secondary} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: theme.text.primary }]}
              placeholder="Confirm Password"
              placeholderTextColor={theme.text.disabled}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              autoCapitalize="none"
            />
            </View>

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleSignup}
              disabled={loading}
            >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Create Account</Text>
              )}
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={[styles.footerText, { color: theme.text.secondary }]}>Already have an account? </Text>
              <TouchableOpacity onPress={() => router.back()}>
                <Text style={styles.linkText}>Sign In</Text>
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
    fontSize: 14,
    color: QuadrangularTheme.purple,
    fontWeight: '600',
  },
});
