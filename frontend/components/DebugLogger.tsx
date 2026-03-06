import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme } from '../constants/theme';

// Capturar console.log, console.error, console.warn
const logs: Array<{ type: 'log' | 'error' | 'warn', message: string, timestamp: string }> = [];
const MAX_LOGS = 500; // Máximo de logs almacenados

const originalLog = console.log;
const originalError = console.error;
const originalWarn = console.warn;

console.log = (...args: any[]) => {
  const timestamp = new Date().toLocaleTimeString();
  const message = args.map(arg => 
    typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
  ).join(' ');
  
  logs.push({ type: 'log', message, timestamp });
  if (logs.length > MAX_LOGS) logs.shift();
  
  originalLog(...args);
};

console.error = (...args: any[]) => {
  const timestamp = new Date().toLocaleTimeString();
  const message = args.map(arg => 
    typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
  ).join(' ');
  
  logs.push({ type: 'error', message, timestamp });
  if (logs.length > MAX_LOGS) logs.shift();
  
  originalError(...args);
};

console.warn = (...args: any[]) => {
  const timestamp = new Date().toLocaleTimeString();
  const message = args.map(arg => 
    typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
  ).join(' ');
  
  logs.push({ type: 'warn', message, timestamp });
  if (logs.length > MAX_LOGS) logs.shift();
  
  originalWarn(...args);
};

interface DebugLoggerProps {
  visible: boolean;
  onClose: () => void;
}

export const DebugLogger: React.FC<DebugLoggerProps> = ({ visible, onClose }) => {
  const [displayLogs, setDisplayLogs] = useState(logs);
  const [filter, setFilter] = useState<'all' | 'log' | 'error' | 'warn'>('all');

  useEffect(() => {
    if (visible) {
      // Actualizar logs cada segundo cuando está visible
      const interval = setInterval(() => {
        setDisplayLogs([...logs]);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [visible]);

  const filteredLogs = filter === 'all' 
    ? displayLogs 
    : displayLogs.filter(l => l.type === filter);

  const clearLogs = () => {
    logs.length = 0;
    setDisplayLogs([]);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Debug Logs ({filteredLogs.length})</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={28} color={QuadrangularTheme.text.primary} />
          </TouchableOpacity>
        </View>

        {/* Filters */}
        <View style={styles.filters}>
          <TouchableOpacity 
            style={[styles.filterBtn, filter === 'all' && styles.filterBtnActive]}
            onPress={() => setFilter('all')}
          >
            <Text style={styles.filterText}>All</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.filterBtn, filter === 'log' && styles.filterBtnActive]}
            onPress={() => setFilter('log')}
          >
            <Text style={styles.filterText}>Logs</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.filterBtn, filter === 'error' && styles.filterBtnActive]}
            onPress={() => setFilter('error')}
          >
            <Text style={styles.filterText}>Errors</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.filterBtn, filter === 'warn' && styles.filterBtnActive]}
            onPress={() => setFilter('warn')}
          >
            <Text style={styles.filterText}>Warnings</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.clearBtn} onPress={clearLogs}>
            <Ionicons name="trash" size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Logs */}
        <ScrollView style={styles.logsContainer}>
          {filteredLogs.length === 0 ? (
            <Text style={styles.emptyText}>No logs yet...</Text>
          ) : (
            filteredLogs.map((log, index) => (
              <View 
                key={index} 
                style={[
                  styles.logItem,
                  log.type === 'error' && styles.logError,
                  log.type === 'warn' && styles.logWarn,
                ]}
              >
                <Text style={styles.logTimestamp}>{log.timestamp}</Text>
                <Text 
                  style={[
                    styles.logMessage,
                    log.type === 'error' && styles.logMessageError,
                    log.type === 'warn' && styles.logMessageWarn,
                  ]}
                >
                  {log.message}
                </Text>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#2a2a2a',
    borderBottomWidth: 1,
    borderBottomColor: '#3a3a3a',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  filters: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    backgroundColor: '#2a2a2a',
  },
  filterBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#3a3a3a',
  },
  filterBtnActive: {
    backgroundColor: QuadrangularTheme.purple,
  },
  filterText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  clearBtn: {
    marginLeft: 'auto',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#e53e3e',
  },
  logsContainer: {
    flex: 1,
    padding: 12,
  },
  emptyText: {
    color: '#888',
    textAlign: 'center',
    marginTop: 32,
    fontSize: 14,
  },
  logItem: {
    backgroundColor: '#2a2a2a',
    padding: 12,
    borderRadius: 6,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: QuadrangularTheme.purple,
  },
  logError: {
    borderLeftColor: '#e53e3e',
    backgroundColor: '#3a2020',
  },
  logWarn: {
    borderLeftColor: '#fbbf24',
    backgroundColor: '#3a3520',
  },
  logTimestamp: {
    fontSize: 10,
    color: '#888',
    marginBottom: 4,
  },
  logMessage: {
    fontSize: 12,
    color: '#e0e0e0',
    fontFamily: 'monospace',
  },
  logMessageError: {
    color: '#ff6b6b',
  },
  logMessageWarn: {
    color: '#fbbf24',
  },
});
