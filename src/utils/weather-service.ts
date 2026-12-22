export const DOMESTIC_CITY_COORDS: Record<string, [number, number]> = {
  '洛阳': [34.6735, 112.4368], '郑州': [34.7578, 113.6486], '开封': [34.7972, 114.3076], '南阳': [32.9908, 112.5283],
  '新乡': [35.3036, 113.9268], '焦作': [35.2159, 113.2418], '安阳': [36.0984, 114.3924], '平顶山': [33.7662, 113.1928],
  '许昌': [34.0353, 113.8526], '信阳': [32.1470, 114.0913], '周口': [33.6251, 114.6970], '驻马店': [32.9794, 114.0247],
  '商丘': [34.4142, 115.6564], '北京': [39.9042, 116.4074], '上海': [31.2304, 121.4737], '广州': [23.1291, 113.2644],
  '深圳': [22.5431, 114.0579], '天津': [39.1422, 117.1767], '重庆': [29.5603, 106.5577], '杭州': [30.2937, 120.1614],
  '南京': [32.0617, 118.7778], '武汉': [30.5833, 114.2667], '成都': [30.6667, 104.0667], '西安': [34.2583, 108.9286],
  '济南': [36.6512, 117.1201], '青岛': [36.0671, 120.3826], '合肥': [31.8206, 117.2272], '长沙': [28.2282, 112.9388],
  '福州': [26.0745, 119.2965], '厦门': [24.4798, 118.0894], '昆明': [25.0406, 102.7123], '贵阳': [26.6477, 106.6302],
  '南宁': [22.8170, 108.3665], '沈阳': [41.8057, 123.4315], '大连': [38.9140, 121.6147], '长春': [43.8171, 125.3235],
  '哈尔滨': [45.8038, 126.5349], '石家庄': [38.0428, 114.5149], '太原': [37.8706, 112.5489], '南昌': [28.6829, 115.8582],
  '海口': [20.0440, 110.1999], '三亚': [18.2528, 109.5120], '兰州': [36.0611, 103.8343], '银川': [38.4872, 106.2309],
  '西宁': [36.6232, 101.7789], '乌鲁木齐': [43.8256, 87.6168], '呼和浩特': [40.8415, 111.7511], '拉萨': [29.6525, 91.1721],
};

export function findDomesticCityCoords(rawCity: string): [number, number] | undefined {
  if (!rawCity) return undefined;
  if (DOMESTIC_CITY_COORDS[rawCity]) return DOMESTIC_CITY_COORDS[rawCity];
  for (const [k, c] of Object.entries(DOMESTIC_CITY_COORDS)) {
    if (rawCity.includes(k) || k.includes(rawCity)) return c;
  }
  return undefined;
}

export function classifyOpenMeteoWeather(code: number, tempC: number) {
  let condition = '晴空';
  let isRaining = false;
  let isSnowing = false;
  let isCloudy = false;

  if ([51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(code)) {
    condition = '雨天';
    isRaining = true;
  } else if ([71, 73, 75, 85, 86].includes(code)) {
    condition = '飘雪';
    isSnowing = true;
  } else if ([2, 3, 45, 48].includes(code)) {
    condition = '多云';
    isCloudy = true;
  }

  return {
    temp: `${Math.round(tempC)}°C`,
    condition,
    isRaining,
    isSnowing,
    isCloudy,
  };
}

export function parseDomesticProvinceCity(locationName: string): { province: string; city: string } | null {
  if (!locationName) return null;
  const parts = locationName.split(/\s*[·•,，/]\s*/).map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return { province: parts[0], city: parts[1] };
  }
  const single = parts[0] || '';
  if (!single) return null;
  if (['北京', '上海', '天津', '重庆'].some((m) => single.includes(m))) {
    const clean = single.replace(/市$/, '');
    return { province: clean, city: clean };
  }
  return { province: single, city: single };
}

export function classifyTencentWeather(weatherText: string, tempC: number) {
  const txt = (weatherText || '').trim();
  let condition = '晴空';
  let isRaining = false;
  let isSnowing = false;
  let isCloudy = false;

  if (/雪|冰粒|冻雨|霰/.test(txt)) {
    condition = '飘雪';
    isSnowing = true;
  } else if (/雨|雷/.test(txt)) {
    condition = '雨天';
    isRaining = true;
  } else if (/阴|多云|雾|霾|浮尘|扬沙|沙尘/.test(txt)) {
    condition = txt === '阴' ? '阴天' : '多云';
    isCloudy = true;
  }

  return {
    temp: `${Math.round(tempC)}°C`,
    condition,
    isRaining,
    isSnowing,
    isCloudy,
  };
}

export function classifyWttrWeather(code: number, tempC: number) {
  let condition = '晴空';
  let isRaining = false;
  let isSnowing = false;
  let isCloudy = false;

  const rainCodes = [176, 263, 266, 281, 284, 293, 296, 299, 302, 305, 308, 311, 314, 353, 356, 359, 386, 389];
  const snowCodes = [179, 182, 185, 227, 230, 317, 320, 323, 326, 329, 332, 335, 338, 350, 362, 365, 368, 371, 374, 377, 392, 395];
  const cloudCodes = [116, 119, 122, 143, 248, 260];

  if (rainCodes.includes(code)) {
    condition = '雨天';
    isRaining = true;
  } else if (snowCodes.includes(code)) {
    condition = '飘雪';
    isSnowing = true;
  } else if (cloudCodes.includes(code)) {
    condition = '多云';
    isCloudy = true;
  }

  return {
    temp: `${Math.round(tempC)}°C`,
    condition,
    isRaining,
    isSnowing,
    isCloudy,
  };
}
