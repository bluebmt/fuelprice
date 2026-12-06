import fs from 'node:fs';
import path from 'node:path';

const PETROLIMEX_CMS_URL =
  'https://portals.petrolimex.com.vn/~apis/portals/cms.item/search?x-request=eyJGaWx0ZXJCeSI6eyJBbmQiOlt7IlN5c3RlbUlEIjp7IkVxdWFscyI6IjY3ODNkYzEyNzFmZjQ0OWU5NWI3NGE5NTIwOTY0MTY5In19LHsiUmVwb3NpdG9yeUlEIjp7IkVxdWFscyI6ImE5NTQ1MWUyM2I0NzRmZTU4ODZiZmI3Y2Y4NDNmNTNjIn19LHsiUmVwb3NpdG9yeUVudGl0eUlEIjp7IkVxdWFscyI6IjM4MDEzNzhmZTFlMDQ1YjFhZmExMGRlN2M1Nzc2MTI0In19LHsiU3RhdHVzIjp7IkVxdWFscyI6IlB1Ymxpc2hlZCJ9fV19LCJTb3J0QnkiOnsiTGFzdE1vZGlmaWVkIjoiRGVzY2VuZGluZyJ9LCJQYWdpbmF0aW9uIjp7IlRvdGFsUmVjb3JkcyI6LTEsIlRvdGFsUGFnZXMiOjAsIlBhZ2VTaXplIjowLCJQYWdlTnVtYmVyIjowfX0';

const controller = new AbortController();
const timeout = setTimeout(() => controller.abort(), 15000);

try {
  const res = await fetch(PETROLIMEX_CMS_URL, {
    signal: controller.signal,
    headers: {
      Accept: 'application/json',
      'User-Agent': 'Mozilla/5.0 (compatible; FuelPriceBot/1.0)',
    },
  });
  if (!res.ok) throw new Error(`Petrolimex HTTP ${res.status}`);

  const data = await res.json();
  const objects = Array.isArray(data?.Objects) ? data.Objects : [];

  const mapItem = (obj) => {
    const title = (obj?.Title || '').trim();
    const z1 = Number(obj?.Zone1Price) || 0;
    const z2 = Number(obj?.Zone2Price) || z1;
    if (!title || z1 <= 0) return null;

    const lower = title.toLowerCase();
    if (lower.includes('95-v') || lower.includes('95 v')) {
      return {
        id: 'ron95-5',
        name: title,
        shortName: 'RON 95-V',
        category: 'petrol',
        zone1: z1,
        zone2: z2,
        unit: '₫/L',
        description: 'Xăng cao cấp đạt chuẩn khí thải Euro 5',
        badge: 'Cao cấp',
      };
    }
    if (lower.includes('95-iii') || lower.includes('95 iii') || lower.includes('ron 95')) {
      return {
        id: 'ron95-3',
        name: title,
        shortName: 'RON 95-III',
        category: 'petrol',
        zone1: z1,
        zone2: z2,
        unit: '₫/L',
        description: 'Xăng tiêu chuẩn phổ biến nhất tại Việt Nam',
        badge: 'Phổ biến',
      };
    }
    if (lower.includes('e5') || lower.includes('ron 92')) {
      return {
        id: 'e5-92',
        name: title,
        shortName: 'E5 RON 92',
        category: 'petrol',
        zone1: z1,
        zone2: z2,
        unit: '₫/L',
        description: 'Xăng sinh học pha 5% Ethanol',
      };
    }
    if (lower.includes('0,05') || lower.includes('0.05')) {
      return {
        id: 'do-005s',
        name: title,
        shortName: 'Dầu DO 0.05S',
        category: 'diesel',
        zone1: z1,
        zone2: z2,
        unit: '₫/L',
        description: 'Dầu Diesel tiêu chuẩn cho SUV & Bán tải',
        badge: 'Phổ biến',
      };
    }
    if (lower.includes('0,001') || lower.includes('0.001')) {
      return {
        id: 'do-0001s',
        name: title,
        shortName: 'Dầu DO 0.001S',
        category: 'diesel',
        zone1: z1,
        zone2: z2,
        unit: '₫/L',
        description: 'Dầu Diesel sạch cao cấp chuẩn Euro 5',
      };
    }
    return null;
  };

  const prices = objects.map(mapItem).filter(Boolean);
  if (prices.length === 0) {
    throw new Error('No valid fuel prices parsed from Petrolimex');
  }

  const outDir = path.resolve('docs');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, 'fuel-prices.json'),
    JSON.stringify(
      {
        updatedAt: objects[0]?.LastModified || new Date().toISOString(),
        source: 'Petrolimex',
        prices,
      },
      null,
      2
    ) + '\n',
    'utf8'
  );
  console.log(`Updated ${prices.length} items successfully.`);
} finally {
  clearTimeout(timeout);
}