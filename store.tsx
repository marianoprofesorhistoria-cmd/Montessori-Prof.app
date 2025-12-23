
import React, { createContext, useContext, useState, useEffect } from 'react';
import { Course, Student, Evaluation, Grade, User, CalendarActivity, AIInsight } from './types.ts';
import { GoogleGenAI } from "@google/genai";

interface AppState {
  user: User | null;
  courses: Course[];
  students: Student[];
  evaluations: Evaluation[];
  activities: CalendarActivity[];
  grades: Grade[];
  insights: AIInsight[];
  isSyncing: boolean;
  login: (email: string) => void;
  logout: () => void;
  updateUser: (updates: Partial<User>) => void;
  addCourse: (course: Omit<Course, 'id'>) => void;
  addStudent: (student: Omit<Student, 'id'>) => void;
  addStudentsBulk: (newStudents: Omit<Student, 'id'>[]) => void;
  updateStudent: (id: string, updates: Partial<Student>) => void;
  deleteStudent: (id: string) => void;
  addEvaluation: (evalItem: Omit<Evaluation, 'id'>) => void;
  updateGrade: (studentId: string, evaluationId: string, score: number) => void;
  generateAIInsights: () => Promise<void>;
  generateReport: (courseId: string) => Promise<string>;
}

const AppContext = createContext<AppState | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isSyncing, setIsSyncing] = useState(false);
  const [insights, setInsights] = useState<AIInsight[]>([]);

  // Local Storage Initialization
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('montessori_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [courses, setCourses] = useState<Course[]>(() => {
    const saved = localStorage.getItem('montessori_courses');
    return saved ? JSON.parse(saved) : [
      { id: '1', subject: 'Lengua y Literatura', teacher: 'María Montessori', academicYear: '2024', taller: 'Taller 3', year: 1, division: 'A' }
    ];
  });

  const [students, setStudents] = useState<Student[]>(() => {
    const saved = localStorage.getItem('montessori_students');
    return saved ? JSON.parse(saved) : [];
  });

  const [evaluations, setEvaluations] = useState<Evaluation[]>(() => {
    const saved = localStorage.getItem('montessori_evaluations');
    return saved ? JSON.parse(saved) : [];
  });

  const [activities, setActivities] = useState<CalendarActivity[]>(() => {
    const saved = localStorage.getItem('montessori_activities');
    return saved ? JSON.parse(saved) : [];
  });

  const [grades, setGrades] = useState<Grade[]>(() => {
    const saved = localStorage.getItem('montessori_grades');
    return saved ? JSON.parse(saved) : [];
  });

  // Sync effect (Mock Backend)
  useEffect(() => {
    if (user) {
      setIsSyncing(true);
      const timer = setTimeout(() => {
        localStorage.setItem('montessori_user', JSON.stringify(user));
        localStorage.setItem('montessori_courses', JSON.stringify(courses));
        localStorage.setItem('montessori_students', JSON.stringify(students));
        localStorage.setItem('montessori_evaluations', JSON.stringify(evaluations));
        localStorage.setItem('montessori_activities', JSON.stringify(activities));
        localStorage.setItem('montessori_grades', JSON.stringify(grades));
        setIsSyncing(false);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [user, courses, students, evaluations, activities, grades]);

  const login = (email: string) => {
    setUser({ id: 'u1', name: 'María Montessori', email, role: 'Docente', academicYear: '2024' });
  };

  const logout = () => {
    setUser(null);
    localStorage.clear();
  };

  const updateUser = (updates: Partial<User>) => setUser(prev => prev ? { ...prev, ...updates } : null);

  const addCourse = (course: Omit<Course, 'id'>) => {
    setCourses([...courses, { ...course, id: Math.random().toString(36).substr(2, 9) }]);
  };

  const addStudent = (student: Omit<Student, 'id'>) => {
    setStudents([...students, { ...student, id: Math.random().toString(36).substr(2, 9) }]);
  };

  const addStudentsBulk = (newStudentsData: Omit<Student, 'id'>[]) => {
    const formatted = newStudentsData.map(s => ({ ...s, id: Math.random().toString(36).substr(2, 9) }));
    setStudents(prev => [...prev, ...formatted]);
  };

  const updateStudent = (id: string, updates: Partial<Student>) => {
    setStudents(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const deleteStudent = (id: string) => {
    setStudents(students.filter(s => s.id !== id));
  };

  const addEvaluation = (evalItem: Omit<Evaluation, 'id'>) => {
    setEvaluations([...evaluations, { ...evalItem, id: Math.random().toString(36).substr(2, 9) }]);
  };

  const updateGrade = (studentId: string, evaluationId: string, score: number) => {
    setGrades(prev => {
      const filtered = prev.filter(g => !(g.studentId === studentId && g.evaluationId === evaluationId));
      return [...filtered, { studentId, evaluationId, score }];
    });
  };

  // AI BACKEND SERVICES
  const generateAIInsights = async () => {
    if (grades.length === 0) return;
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Analiza estas notas de alumnos del Colegio Montessori: ${JSON.stringify(grades)}. 
      Genera 3 insights breves (máximo 15 palabras c/u) sobre el rendimiento general o alumnos específicos. 
      Responde en JSON con formato: [{"type": "warning" | "success" | "info", "message": "..."}]`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { responseMimeType: 'application/json' }
      });
      
      const newInsights = JSON.parse(response.text || '[]');
      setInsights(newInsights);
    } catch (error) {
      console.error("AI Backend Error:", error);
    }
  };

  const generateReport = async (courseId: string): Promise<string> => {
    const course = courses.find(c => c.id === courseId);
    const courseStudents = students.filter(s => s.courseId === courseId);
    const courseGrades = grades.filter(g => courseStudents.some(s => s.id === g.studentId));

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Actúa como directivo del Centro Córdoba Montessori. 
      Escribe un informe pedagógico de 3 párrafos para el curso ${course?.subject} (${course?.taller}).
      Datos de alumnos y notas: ${JSON.stringify(courseStudents)} - ${JSON.stringify(courseGrades)}.
      Usa un tono empático y profesional, mencionando la importancia de la educación para la paz.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt
      });
      
      return response.text || "No se pudo generar el informe en este momento.";
    } catch (error) {
      return "Error al conectar con el servidor de IA.";
    }
  };

  return (
    <AppContext.Provider value={{ 
      user, courses, students, evaluations, activities, grades, insights, isSyncing,
      login, logout, updateUser, addCourse, addStudent, addStudentsBulk, updateStudent, deleteStudent, addEvaluation, updateGrade,
      generateAIInsights, generateReport
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
