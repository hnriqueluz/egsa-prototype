export interface WeatherData {
  temp: number;
  description: string;
  location: string;
  icon: string;
}

const WEATHER_CODES: Record<number, { desc: string; icon: string }> = {
  0: { desc: 'Céu Limpo / Ensolarado', icon: '☀️' },
  1: { desc: 'Predominantemente Ensolarado', icon: '🌤️' },
  2: { desc: 'Parcialmente Nublado', icon: '⛅' },
  3: { desc: 'Nublado', icon: '☁️' },
  45: { desc: 'Nevoeiro', icon: '🌫️' },
  48: { desc: 'Nevoeiro Denso', icon: '🌫️' },
  51: { desc: 'Garoa Leve', icon: '🌧️' },
  53: { desc: 'Garoa Moderada', icon: '🌧️' },
  55: { desc: 'Garoa Intensa', icon: '🌧️' },
  61: { desc: 'Chuva Leve', icon: '🌧️' },
  63: { desc: 'Chuva Moderada', icon: '🌧️' },
  65: { desc: 'Chuva Forte', icon: '🌧️' },
  80: { desc: 'Pancadas de Chuva', icon: '🌦️' },
  95: { desc: 'Trovoadas', icon: '🌩️' }
};

export async function fetchCurrentWeather(): Promise<WeatherData> {
  let lat = -22.754;
  let lon = -47.153;
  let locationName = 'Paulínia, SP';

  // Tentar obter geolocalização do dispositivo se disponível
  if ('geolocation' in navigator) {
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 4000 });
      });
      lat = position.coords.latitude;
      lon = position.coords.longitude;
      locationName = 'Localização Atual';
    } catch {
      // Usar localização padrão Paulínia/SP
      lat = -22.754;
      lon = -47.153;
      locationName = 'Paulínia, SP';
    }
  }

  try {
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
    if (!res.ok) throw new Error('Falha ao buscar dados de clima');
    
    const data = await res.json();
    const current = data.current_weather;
    const weatherInfo = WEATHER_CODES[current.weathercode] || { desc: 'Tempo Firme', icon: '🌤️' };

    return {
      temp: Math.round(current.temperature),
      description: weatherInfo.desc,
      location: locationName,
      icon: weatherInfo.icon
    };
  } catch (err) {
    console.warn('Erro ao carregar clima:', err);
    return {
      temp: 26,
      description: 'Ensolarado',
      location: 'Paulínia, SP',
      icon: '☀️'
    };
  }
}
