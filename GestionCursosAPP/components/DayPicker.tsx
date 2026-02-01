import React, { useState } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView } from 'react-native'

interface DayPickerProps {
  selectedDay: string
  onSelectDay: (day: string) => void
}

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

export const DayPicker: React.FC<DayPickerProps> = ({ selectedDay, onSelectDay }) => {
  const [showPicker, setShowPicker] = useState(false)

  return (
    <>
      <TouchableOpacity
        style={styles.pickerButton}
        onPress={() => setShowPicker(true)}
      >
        <Text style={styles.pickerButtonText}>{selectedDay || 'Seleccionar día...'}</Text>
        <Text style={styles.pickerButtonArrow}>▼</Text>
      </TouchableOpacity>

      <Modal visible={showPicker} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModal}>
            <Text style={styles.pickerTitle}>Seleccionar Día</Text>
            <ScrollView style={styles.daysList}>
              {DIAS.map((dia) => (
                <TouchableOpacity
                  key={dia}
                  style={[
                    styles.dayItem,
                    selectedDay === dia && styles.dayItemSelected,
                  ]}
                  onPress={() => {
                    onSelectDay(dia)
                    setShowPicker(false)
                  }}
                >
                  <Text
                    style={[
                      styles.dayItemText,
                      selectedDay === dia && styles.dayItemTextSelected,
                    ]}
                  >
                    {dia}
                  </Text>
                  {selectedDay === dia && <Text style={styles.checkmark}>✓</Text>}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setShowPicker(false)}
            >
              <Text style={styles.closeButtonText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  )
}

const styles = StyleSheet.create({
  pickerButton: {
    borderWidth: 1,
    borderColor: '#ecf0f1',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  pickerButtonText: {
    fontSize: 14,
    color: '#2c3e50',
    flex: 1,
  },
  pickerButtonArrow: {
    fontSize: 12,
    color: '#155BB4',
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerModal: {
    backgroundColor: '#fff',
    borderRadius: 12,
    width: '80%',
    maxHeight: '60%',
    overflow: 'hidden',
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
    textAlign: 'center',
  },
  daysList: {
    paddingVertical: 8,
  },
  dayItem: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dayItemSelected: {
    backgroundColor: '#e3f2fd',
  },
  dayItemText: {
    fontSize: 15,
    color: '#2c3e50',
  },
  dayItemTextSelected: {
    fontWeight: '600',
    color: '#155BB4',
  },
  checkmark: {
    fontSize: 18,
    color: '#27ae60',
    fontWeight: 'bold',
  },
  closeButton: {
    backgroundColor: '#155BB4',
    padding: 12,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#ecf0f1',
  },
  closeButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
})
