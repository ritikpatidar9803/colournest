import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const SettingsContext = createContext(null);

export const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState({
    announcementText: 'Fun Learning Starts Here! Affordable Printable E-Books for Kids.',
    announcementActive: true,
    heroHeading: 'Little Hands, Big Creativity!',
    heroSubheading:
      'Discover fun-filled colouring books and printable activities designed to make learning exciting for little ones.',
    contactEmail: 'jimmyindia.com@gmail.com',
    contactPhone: '+91 72250 24571',
    contactAddress: 'Ratlam, Madhya Pradesh, 457001, India',
    socialLinks: {},
    testimonials: [],
    faqs: [],
  });

  const fetchSettings = async () => {
    try {
      const { data } = await api.get('/settings');
      if (data?.settings) {
        setSettings(data.settings);
      }
    } catch {
      // Fallback to default settings
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, setSettings, refreshSettings: fetchSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
