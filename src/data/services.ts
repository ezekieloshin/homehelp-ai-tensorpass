import type { HomeService } from '../types/support.ts';

export const services: readonly HomeService[] = [
  {
    category: 'plumbing',
    title: 'Plumbing',
    description: 'Leaks, drains, fixtures and water heater questions.',
    icon: 'plumbing',
    keywords: ['pipe', 'leak', 'drain', 'faucet', 'tap', 'toilet', 'water heater', 'sink'],
  },
  {
    category: 'electrical',
    title: 'Electrical',
    description: 'Help understanding outlets, lighting and electrical issues.',
    icon: 'electrical',
    keywords: ['outlet', 'breaker', 'wiring', 'power', 'light', 'switch', 'electrician'],
  },
  {
    category: 'hvac',
    title: 'HVAC',
    description: 'Heating, cooling and indoor comfort support.',
    icon: 'hvac',
    keywords: ['heating', 'cooling', 'air conditioner', 'furnace', 'thermostat', 'heat pump'],
  },
  {
    category: 'appliance_repair',
    title: 'Appliance Repair',
    description: 'Troubleshoot the appliances you rely on every day.',
    icon: 'appliance',
    keywords: [
      'washer',
      'washing machine',
      'dryer',
      'dishwasher',
      'refrigerator',
      'fridge',
      'oven',
      'stove',
      'microwave',
    ],
  },
];
