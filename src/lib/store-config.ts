// Store facts shown in the interface. Delivery fees must match server/oms-checkout.ts.
export const WHATSAPP_NUMBER = '94721272082'
export const WHATSAPP_DISPLAY = '072 127 2082'
export const COD_DELIVERY_FEE = 400
export const whatsappLink = (text?: string) => `https://wa.me/${WHATSAPP_NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ''}`
export const formatLKR = (value: number) => `Rs. ${Math.round(value).toLocaleString('en-LK')}`

export const categoryLabels: Record<string, string> = {
  'development-boards': 'Development boards', sensors: 'Sensors & modules', displays: 'Displays',
  robotics: 'Robotics & DIY kits', filament: '3D printing filament', '3d-printed-models': '3D printed models',
  'display-racks': 'Display racks', 'rc-cars': 'RC cars & trucks', drones: 'Camera drones',
  'drone-spare-parts': 'Drone spares', 'gel-blasters': 'Gel blasters',
}
export const categoryLabel = (category: string) => categoryLabels[category] || category.replace(/-/g, ' ')

// Navigation groups combine existing catalogue categories; nothing in the data changes.
export type StoreGroup = { id: string; label: string; categories: string[]; blurb: string }
export const storeGroups: StoreGroup[] = [
  { id: '3d-printing', label: '3D Printing', categories: ['filament', '3d-printed-models', 'display-racks'], blurb: 'Filament, printed models and display racks.' },
  { id: 'electronics', label: 'Electronics', categories: ['development-boards', 'sensors', 'displays'], blurb: 'Boards, sensors and displays.' },
  { id: 'robotics', label: 'Robotics', categories: ['robotics'], blurb: 'Robot kits, chassis and motor drivers.' },
  { id: 'rc-drones', label: 'RC and Drones', categories: ['rc-cars', 'drones', 'drone-spare-parts', 'gel-blasters'], blurb: 'RC cars, camera drones and spares.' },
]
// Extra groupings used by homepage tiles; not shown in the main navigation.
export const extraGroups: StoreGroup[] = [
  { id: 'drones', label: 'Drones and accessories', categories: ['drones', 'drone-spare-parts'], blurb: 'Camera drones, batteries and spare parts.' },
]
export const groupFor = (id: string) => [...storeGroups, ...extraGroups].find(group => group.id === id)
