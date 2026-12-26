import { create } from 'zustand';
import { auth, getDb } from '../services/firebase';

const keyFor = uid => 'skillverse_student_profile_data:' + uid;
const defaultProfileData = {
  personalInfo: {
    fullName: '',
    displayName: '',
    headline: '',
    bio: '',
    email: '',
    phone: '',
    location: '',
    dob: '',
    avatarUrl: '',
    linkedin: '',
    github: '',
    portfolio: '',
    leetcode: '',
    status: '',
    verifiedStudent: false,
  },

  education: {
    college: '', degree: '', specialization: '', academicYear: '', graduationYear: '',
    cgpa: '', maxCgpa: 10, history: [], coursework: [],
  },
  skills: [], experiences: [], projects: [], certifications: [], achievements: [],
  careerPreferences: {
    targetRoles: [], preferredLocations: [], preferredIndustries: [], workMode: '',
    expectedCtc: '', availability: '', relocation: false,
  },
};

function loadProfile(data = {}) {
  const profile = {};
  for (const [key, fallback] of Object.entries(defaultProfileData)) {
    profile[key] = Array.isArray(fallback)
      ? (Array.isArray(data[key]) ? data[key] : [])
      : { ...fallback, ...data[key] };
  }
  return profile;
}

function completeness(profile) {
  const { personalInfo: p, education: e } = profile;
  const checks = [p.fullName, p.email, p.headline, p.bio, p.location, e.college || e.history.length,
    e.degree, profile.skills.length, profile.projects.length, profile.careerPreferences.targetRoles.length];
  return checks.filter(Boolean).length * 10;
}

let session;
export const useStudentProfileStore = create((set, get) => ({
  ...loadProfile(),
  profileStrength: 0,
  ownerId: null,
  saveStatus: 'Local only',
  isEditModalOpen: false,
  setEditModalOpen: open => set({ isEditModalOpen: open }),

  syncWithAuthUser: user => {
    const uid = user?.uid || user?.id || null;
    const cloud = Boolean(uid && auth.currentUser?.uid === uid);
    if (session?.uid === uid && session.cloud === cloud) return;
    const current = { uid, cloud, revision: 0, pending: 0, failed: new Set() };
    session = current;
    let cached;
    try { if (uid) cached = JSON.parse(localStorage.getItem(keyFor(uid))); } catch {}
    const hydrate = (data, saveStatus) => {
      const profile = loadProfile(data || {});
      const info = profile.personalInfo;
      info.fullName ||= user?.displayName || user?.name || '';
      info.displayName ||= info.fullName;
      info.email ||= user?.email || '';
      info.avatarUrl ||= user?.photoURL || user?.avatarUrl || '';
      current.loading = true;
      set({ ...profile, ownerId: uid, saveStatus, isEditModalOpen: false, profileStrength: completeness(profile) });
      current.loading = false;
    };
    hydrate(cached, cloud ? 'Loading profile' : 'Local only');
    if (!cloud) return;
    Promise.all([getDb(), import('firebase/firestore')])
      .then(([db, { doc, getDoc }]) => {
        if (session !== current) return null;
        current.ref = doc(db, 'users', uid);
        return getDoc(current.ref);
      })
      .then((snapshot) => {
        if (!snapshot || session !== current) return;
        const remote = snapshot.data()?.studentProfile;
        const merged = { ...(remote || cached) };
        for (const key of current.changed || []) merged[key] = get()[key];
        hydrate(merged, current.revision ? get().saveStatus : remote ? 'Synced' : 'Local only');
        cacheProfile(get());
      })
      .catch(() => {
        if (session === current && !current.revision) set({ saveStatus: 'Cloud unavailable' });
      });
  },

  // 1. Personal Info Actions
  updatePersonalInfo: (updates) =>
    set((state) => {
      const nextState = {
        personalInfo: { ...state.personalInfo, ...updates },
      };
      return nextState;
    }),

  // 2. Education Actions
  updateEducation: (updates) =>
    set((state) => {
      const nextState = {
        education: { ...state.education, ...updates },
      };
      return nextState;
    }),

  addEducationHistory: (newEdu) =>
    set((state) => {
      const itemWithId = {
        ...newEdu,
        id: newEdu.id || `edu-${Date.now()}`,
      };
      const nextState = {
        education: {
          ...state.education,
          history: [...state.education.history, itemWithId],
        },
      };
      return nextState;
    }),

  updateEducationHistory: (id, updates) =>
    set((state) => {
      const updatedHistory = state.education.history.map((h) =>
        h.id === id ? { ...h, ...updates } : h
      );
      const nextState = {
        education: {
          ...state.education,
          history: updatedHistory,
        },
      };
      return nextState;
    }),

  deleteEducationHistory: (id) =>
    set((state) => {
      const nextState = {
        education: {
          ...state.education,
          history: state.education.history.filter((h) => h.id !== id),
        },
      };
      return nextState;
    }),

  addCoursework: (name) =>
    set((state) => {
      const cleanName = name.trim();
      if (!cleanName || state.education.coursework.includes(cleanName)) return state;
      const nextState = {
        education: {
          ...state.education,
          coursework: [...state.education.coursework, cleanName],
        },
      };
      return nextState;
    }),

  removeCoursework: (name) =>
    set((state) => {
      const nextState = {
        education: {
          ...state.education,
          coursework: state.education.coursework.filter((c) => c !== name),
        },
      };
      return nextState;
    }),

  // 3. Career Preferences Actions
  updateCareerPreferences: (updates) =>
    set((state) => {
      const nextState = {
        careerPreferences: { ...state.careerPreferences, ...updates },
      };
      return nextState;
    }),

  // 4. Skills Actions
  addSkill: (newSkill) =>
    set((state) => {
      const nextState = {
        skills: [...state.skills, { ...newSkill, id: `skill-${Date.now()}` }],
      };
      return nextState;
    }),

  updateSkill: (id, updates) =>
    set((state) => {
      const nextState = {
        skills: state.skills.map((s) => (s.id === id ? { ...s, ...updates } : s)),
      };
      return nextState;
    }),

  removeSkill: (id) =>
    set((state) => {
      const nextState = {
        skills: state.skills.filter((s) => s.id !== id),
      };
      return nextState;
    }),

  // 5. Experience Actions
  addExperience: (newExp) =>
    set((state) => {
      const nextState = {
        experiences: [{ ...newExp, id: `exp-${Date.now()}` }, ...state.experiences],
      };
      return nextState;
    }),

  updateExperience: (id, updates) =>
    set((state) => {
      const nextState = {
        experiences: state.experiences.map((e) => (e.id === id ? { ...e, ...updates } : e)),
      };
      return nextState;
    }),

  deleteExperience: (id) =>
    set((state) => {
      const nextState = {
        experiences: state.experiences.filter((e) => e.id !== id),
      };
      return nextState;
    }),

  // 6. Projects Actions
  addProject: (newProject) =>
    set((state) => {
      const nextState = {
        projects: [{ ...newProject, id: `proj-${Date.now()}` }, ...state.projects],
      };
      return nextState;
    }),

  updateProject: (id, updates) =>
    set((state) => {
      const nextState = {
        projects: state.projects.map((p) => (p.id === id ? { ...p, ...updates } : p)),
      };
      return nextState;
    }),

  deleteProject: (id) =>
    set((state) => {
      const nextState = {
        projects: state.projects.filter((p) => p.id !== id),
      };
      return nextState;
    }),

  // 7. Certifications Actions
  addCertification: (newCert) =>
    set((state) => {
      const nextState = {
        certifications: [...state.certifications, { ...newCert, id: `cert-${Date.now()}` }],
      };
      return nextState;
    }),

  updateCertification: (id, updates) =>
    set((state) => {
      const nextState = {
        certifications: state.certifications.map((c) => (c.id === id ? { ...c, ...updates } : c)),
      };
      return nextState;
    }),

  deleteCertification: (id) =>
    set((state) => {
      const nextState = {
        certifications: state.certifications.filter((c) => c.id !== id),
      };
      return nextState;
    }),

  // 8. Achievements Actions
  addAchievement: (newAch) =>
    set((state) => {
      const nextState = {
        achievements: [...state.achievements, { ...newAch, id: `ach-${Date.now()}` }],
      };
      return nextState;
    }),

  updateAchievement: (id, updates) =>
    set((state) => {
      const nextState = {
        achievements: state.achievements.map((a) => (a.id === id ? { ...a, ...updates } : a)),
      };
      return nextState;
    }),

  deleteAchievement: (id) =>
    set((state) => {
      const nextState = {
        achievements: state.achievements.filter((a) => a.id !== id),
      };
      return nextState;
    }),
}));

function cacheProfile(state) {
  const data = Object.fromEntries(Object.keys(defaultProfileData).map(key => [key, state[key]]));
  try {
    localStorage.setItem(keyFor(state.ownerId), JSON.stringify(data));
    return true;
  } catch { return false; }
}

useStudentProfileStore.subscribe((state, previous) => {
  const current = session;
  if (!current?.uid || current.loading || current.uid !== state.ownerId) return;
  const keys = Object.keys(defaultProfileData).filter(key => state[key] !== previous[key]);
  if (!keys.length) return;
  current.revision++;
  current.changed ??= new Set();
  keys.forEach(key => current.changed.add(key));
  const local = cacheProfile(state);
  const localStatus = local ? 'Saved on this device' : 'Save failed';
  const update = useStudentProfileStore.setState;
  update({ profileStrength: completeness(state), saveStatus: current.cloud ? 'Saving…' : localStatus });
  if (!current.cloud) return;
  const changes = Object.fromEntries(keys.map(key => [key, state[key]]));
  current.pending++;
  const finish = success => {
    if (session !== current) return;
    keys.forEach(key => success ? current.failed.delete(key) : current.failed.add(key));
    if (--current.pending === 0) update({ saveStatus: current.failed.size ? localStatus : 'Synced' });
  };
  import('firebase/firestore').then(({ setDoc }) => setDoc(current.ref, { studentProfile: changes }, { merge: true }))
    .then(() => finish(true), () => finish(false));
});
