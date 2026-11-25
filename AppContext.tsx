import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { v4 as uuidv4 } from 'uuid';

// Types
export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role: 'patient' | 'doctor';
  createdAt: string;
}

export interface Patient extends User {
  age: number;
  gender: string;
  address: string;
}

export interface Doctor extends User {
  medicalRegNo: string;
  clinicCode: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  doctorId: string;
  appointmentDate: string;
  appointmentTime: string;
  tokenNumber: number;
  appointmentType: 'General Consultation' | 'Follow-up Consultation' | 'Walk-in';
  status: 'Booked' | 'Waiting' | 'Your Turn' | 'In Consultation' | 'Completed' | 'Cancelled';
  createdAt: string;
}

export interface Consultation {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  appointmentId: string;
  diagnosis: string;
  prescription: string;
  notes: string;
  consultationDate: string;
}

export interface ClinicSettings {
  clinicName: string;
  doctorName: string;
  openingTime: string;
  closingTime: string;
  consultationDuration: number;
  breakStart: string;
  breakEnd: string;
  workingDays: string[];
  maxAppointmentsPerDay: number;
}

export interface Notification {
  id: string;
  userId: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: string;
}

// Storage helpers
const STORAGE_KEYS = {
  USERS: 'mediq_users',
  APPOINTMENTS: 'mediq_appointments',
  CONSULTATIONS: 'mediq_consultations',
  SETTINGS: 'mediq_settings',
  NOTIFICATIONS: 'mediq_notifications',
  CURRENT_USER: 'mediq_current_user',
  TOKEN_COUNTER: 'mediq_token_counter',
};

function getFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setToStorage<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

const DEFAULT_SETTINGS: ClinicSettings = {
  clinicName: 'MediQueue Clinic',
  doctorName: 'Dr. Tasveer',
  openingTime: '09:00',
  closingTime: '17:00',
  consultationDuration: 15,
  breakStart: '13:00',
  breakEnd: '13:30',
  workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  maxAppointmentsPerDay: 30,
};

// Initialize default doctor account
function initializeDefaults() {
  const users = getFromStorage<User[]>(STORAGE_KEYS.USERS, []);
  if (!users.find(u => u.role === 'doctor')) {
    const defaultDoctor: Doctor = {
      id: uuidv4(),
      fullName: 'Dr. Tasveer',
      email: 'doctor@mediq.com',
      phone: '9876543210',
      password: 'doctor123',
      role: 'doctor',
      medicalRegNo: 'MCI-2024-001',
      clinicCode: 'MEDIQ2024',
      createdAt: new Date().toISOString(),
    };
    users.push(defaultDoctor);
    setToStorage(STORAGE_KEYS.USERS, users);
  }
  if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
    setToStorage(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  }
}

// Context
interface AppContextType {
  currentUser: User | null;
  users: User[];
  appointments: Appointment[];
  consultations: Consultation[];
  settings: ClinicSettings;
  notifications: Notification[];
  login: (email: string, password: string) => { success: boolean; message: string; role?: string };
  logout: () => void;
  registerPatient: (data: Omit<Patient, 'id' | 'role' | 'createdAt'>) => { success: boolean; message: string };
  registerDoctor: (data: Omit<Doctor, 'id' | 'role' | 'createdAt'>) => { success: boolean; message: string };
  bookAppointment: (data: Omit<Appointment, 'id' | 'tokenNumber' | 'status' | 'createdAt'>) => { success: boolean; message: string; token?: number };
  cancelAppointment: (id: string) => void;
  updateAppointmentStatus: (id: string, status: Appointment['status']) => void;
  updateQueueOrder: (date: string, appointmentIds: string[]) => void;
  addConsultation: (data: Omit<Consultation, 'id' | 'consultationDate'>) => void;
  updateSettings: (settings: Partial<ClinicSettings>) => void;
  updateProfile: (data: Partial<User>) => void;
  addNotification: (userId: string, message: string, type: Notification['type']) => void;
  markNotificationsRead: () => void;
  getTodayQueue: () => Appointment[];
  getNextToken: (date: string) => number;
  getAvailableSlots: (date: string) => string[];
  getAllPatients: () => Patient[];
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    initializeDefaults();
    return getFromStorage<User | null>(STORAGE_KEYS.CURRENT_USER, null);
  });
  const [users, setUsers] = useState<User[]>(() => getFromStorage(STORAGE_KEYS.USERS, []));
  const [appointments, setAppointments] = useState<Appointment[]>(() => getFromStorage(STORAGE_KEYS.APPOINTMENTS, []));
  const [consultations, setConsultations] = useState<Consultation[]>(() => getFromStorage(STORAGE_KEYS.CONSULTATIONS, []));
  const [settings, setSettings] = useState<ClinicSettings>(() => getFromStorage(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS));
  const [notifications, setNotifications] = useState<Notification[]>(() => getFromStorage(STORAGE_KEYS.NOTIFICATIONS, []));

  // Persist state changes
  useEffect(() => { setToStorage(STORAGE_KEYS.CURRENT_USER, currentUser); }, [currentUser]);
  useEffect(() => { setToStorage(STORAGE_KEYS.USERS, users); }, [users]);
  useEffect(() => { setToStorage(STORAGE_KEYS.APPOINTMENTS, appointments); }, [appointments]);
  useEffect(() => { setToStorage(STORAGE_KEYS.CONSULTATIONS, consultations); }, [consultations]);
  useEffect(() => { setToStorage(STORAGE_KEYS.SETTINGS, settings); }, [settings]);
  useEffect(() => { setToStorage(STORAGE_KEYS.NOTIFICATIONS, notifications); }, [notifications]);

  const login = useCallback((email: string, password: string) => {
    const user = users.find(u => u.email === email && u.password === password);
    if (!user) return { success: false, message: 'Invalid email or password' };
    setCurrentUser(user);
    return { success: true, message: 'Login successful', role: user.role };
  }, [users]);

  const logout = useCallback(() => {
    setCurrentUser(null);
  }, []);

  const registerPatient = useCallback((data: Omit<Patient, 'id' | 'role' | 'createdAt'>) => {
    if (users.find(u => u.email === data.email)) {
      return { success: false, message: 'Email already registered' };
    }
    const newPatient: Patient = {
      ...data,
      id: uuidv4(),
      role: 'patient',
      createdAt: new Date().toISOString(),
    };
    setUsers(prev => [...prev, newPatient]);
    return { success: true, message: 'Registration successful' };
  }, [users]);

  const registerDoctor = useCallback((data: Omit<Doctor, 'id' | 'role' | 'createdAt'>) => {
    if (users.find(u => u.email === data.email)) {
      return { success: false, message: 'Email already registered' };
    }
    if (data.clinicCode !== 'MEDIQ2024') {
      return { success: false, message: 'Invalid clinic registration code' };
    }
    const newDoctor: Doctor = {
      ...data,
      id: uuidv4(),
      role: 'doctor',
      createdAt: new Date().toISOString(),
    };
    setUsers(prev => [...prev, newDoctor]);
    return { success: true, message: 'Doctor registration successful' };
  }, [users]);

  const getNextToken = useCallback((date: string) => {
    const todayAppts = appointments.filter(a => a.appointmentDate === date && a.status !== 'Cancelled');
    const maxToken = todayAppts.reduce((max, a) => Math.max(max, a.tokenNumber), 0);
    return maxToken + 1;
  }, [appointments]);

  const getAvailableSlots = useCallback((date: string) => {
    const slots: string[] = [];
    const [openH, openM] = settings.openingTime.split(':').map(Number);
    const [closeH, closeM] = settings.closingTime.split(':').map(Number);
    const [breakSH, breakSM] = settings.breakStart.split(':').map(Number);
    const [breakEH, breakEM] = settings.breakEnd.split(':').map(Number);
    
    let current = openH * 60 + openM;
    const end = closeH * 60 + closeM;
    const breakStart = breakSH * 60 + breakSM;
    const breakEnd = breakEH * 60 + breakEM;
    
    const bookedSlots = appointments
      .filter(a => a.appointmentDate === date && a.status !== 'Cancelled')
      .map(a => a.appointmentTime);

    while (current < end) {
      if (current >= breakStart && current < breakEnd) {
        current += settings.consultationDuration;
        continue;
      }
      const h = Math.floor(current / 60);
      const m = current % 60;
      const timeStr = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
      if (!bookedSlots.includes(timeStr)) {
        slots.push(timeStr);
      }
      current += settings.consultationDuration;
    }
    return slots;
  }, [settings, appointments]);

  const bookAppointment = useCallback((data: Omit<Appointment, 'id' | 'tokenNumber' | 'status' | 'createdAt'>) => {
    const existing = appointments.find(
      a => a.appointmentDate === data.appointmentDate && a.appointmentTime === data.appointmentTime && a.status !== 'Cancelled'
    );
    if (existing) return { success: false, message: 'This time slot is already booked' };
    
    const token = getNextToken(data.appointmentDate);
    const newAppt: Appointment = {
      ...data,
      id: uuidv4(),
      tokenNumber: token,
      status: 'Booked',
      createdAt: new Date().toISOString(),
    };
    setAppointments(prev => [...prev, newAppt]);
    addNotification(data.doctorId, `New appointment from ${data.patientName} on ${data.appointmentDate}`, 'info');
    return { success: true, message: 'Appointment booked successfully', token };
  }, [appointments, getNextToken]);

  const cancelAppointment = useCallback((id: string) => {
    setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: 'Cancelled' as const } : a));
  }, []);

  const updateAppointmentStatus = useCallback((id: string, status: Appointment['status']) => {
    setAppointments(prev => prev.map(a => a.id === id ? { ...a, status } : a));
    const appt = appointments.find(a => a.id === id);
    if (appt && status === 'Your Turn') {
      addNotification(appt.patientId, "It's your turn! Please proceed to the consultation room.", 'success');
    }
  }, [appointments]);

  const updateQueueOrder = useCallback((date: string, appointmentIds: string[]) => {
    setAppointments(prev => {
      const updated = [...prev];
      appointmentIds.forEach((id, index) => {
        const apptIdx = updated.findIndex(a => a.id === id);
        if (apptIdx !== -1) {
          updated[apptIdx] = { ...updated[apptIdx], tokenNumber: index + 1 };
        }
      });
      return updated;
    });
  }, []);

  const addConsultation = useCallback((data: Omit<Consultation, 'id' | 'consultationDate'>) => {
    const newConsultation: Consultation = {
      ...data,
      id: uuidv4(),
      consultationDate: new Date().toISOString(),
    };
    setConsultations(prev => [...prev, newConsultation]);
  }, []);

  const updateSettings = useCallback((newSettings: Partial<ClinicSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  }, []);

  const updateProfile = useCallback((data: Partial<User>) => {
    if (!currentUser) return;
    const updated = { ...currentUser, ...data };
    setCurrentUser(updated);
    setUsers(prev => prev.map(u => u.id === currentUser.id ? updated : u));
  }, [currentUser]);

  const addNotification = useCallback((userId: string, message: string, type: Notification['type']) => {
    const notif: Notification = {
      id: uuidv4(),
      userId,
      message,
      type,
      read: false,
      createdAt: new Date().toISOString(),
    };
    setNotifications(prev => [notif, ...prev]);
  }, []);

  const markNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    setNotifications(prev => prev.map(n => n.userId === currentUser.id ? { ...n, read: true } : n));
  }, [currentUser]);

  const getTodayQueue = useCallback(() => {
    const today = new Date().toISOString().split('T')[0];
    return appointments
      .filter(a => a.appointmentDate === today && a.status !== 'Cancelled')
      .sort((a, b) => a.tokenNumber - b.tokenNumber);
  }, [appointments]);

  const getAllPatients = useCallback((): Patient[] => {
    return users.filter(u => u.role === 'patient') as Patient[];
  }, [users]);

  return (
    <AppContext.Provider value={{
      currentUser, users, appointments, consultations, settings, notifications,
      login, logout, registerPatient, registerDoctor, bookAppointment,
      cancelAppointment, updateAppointmentStatus, updateQueueOrder,
      addConsultation, updateSettings, updateProfile, addNotification,
      markNotificationsRead, getTodayQueue, getNextToken, getAvailableSlots, getAllPatients,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
