export interface SystemExerciseSeed {
  id: string;
  name: string;
  nameTh: string;
  muscleGroup:
    | 'chest'
    | 'back'
    | 'shoulders'
    | 'quads'
    | 'hamstrings'
    | 'glutes'
    | 'calves'
    | 'biceps'
    | 'triceps'
    | 'core'
    | 'full_body';
  equipmentType: 'barbell' | 'dumbbell' | 'machine' | 'bodyweight' | 'cable' | 'other';
  notes: string;
}

/**
 * 34 Canonical System Exercises (Push / Pull / Legs / Core)
 * Deterministic RFC-4122 UUIDs ensure offline-seeded frontend exercises and
 * backend PostgreSQL records share identical IDs with zero FK conflicts.
 */
export const SYSTEM_EXERCISES_SEED: readonly SystemExerciseSeed[] = [
  // --- PUSH: CHEST (อก) ---
  {
    id: '00000000-0000-4000-8000-000000000001',
    name: 'Barbell Bench Press',
    nameTh: 'เบนช์เพรสบาร์เบล (อกกลาง)',
    muscleGroup: 'chest',
    equipmentType: 'barbell',
    notes: 'ท่าหลักสร้างความแข็งแรงอกกลาง ไหล่หน้า และหลังแขน',
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    name: 'Incline Dumbbell Bench Press',
    nameTh: 'อินไคลน์ดัมเบลเพรส (อกบน)',
    muscleGroup: 'chest',
    equipmentType: 'dumbbell',
    notes: 'ปรับเบาะเอียง 30-45 องศา เน้นกล้ามเนื้ออกส่วนบน',
  },
  {
    id: '00000000-0000-4000-8000-000000000003',
    name: 'Dumbbell Flat Bench Press',
    nameTh: 'ดัมเบลเบนช์เพรสนอนราบ (อกกลาง)',
    muscleGroup: 'chest',
    equipmentType: 'dumbbell',
    notes: 'เพิ่มระยะการยืดกล้ามเนื้ออกได้ลึกกว่าบาร์เบล',
  },
  {
    id: '00000000-0000-4000-8000-000000000004',
    name: 'Machine Chest Press',
    nameTh: 'เครื่องเชสต์เพรส (ดันอก)',
    muscleGroup: 'chest',
    equipmentType: 'machine',
    notes: 'คุมวิถีแรงคงที่ เหมาะสำหรับฝึกใกล้ Failure อย่างปลอดภัย',
  },
  {
    id: '00000000-0000-4000-8000-000000000005',
    name: 'Cable Chest Fly',
    nameTh: 'เคเบิลฟลาย (หนีบอก)',
    muscleGroup: 'chest',
    equipmentType: 'cable',
    notes: 'รักษาแรงตึงต่อเนื่องตลอดช่วงการบีบอก',
  },
  {
    id: '00000000-0000-4000-8000-000000000006',
    name: 'Pec Deck Machine Fly',
    nameTh: 'เครื่องเพ็คเด็คฟลาย (หนีบอก)',
    muscleGroup: 'chest',
    equipmentType: 'machine',
    notes: 'แยกกล้ามเนื้ออกโดยไม่ต้องพะวงการทรงตัว',
  },
  {
    id: '00000000-0000-4000-8000-000000000007',
    name: 'Chest Dip',
    nameTh: 'ดิปบาร์คู่เน้นอก',
    muscleGroup: 'chest',
    equipmentType: 'bodyweight',
    notes: 'โน้มตัวไปข้างหน้าเล็กน้อย เน้นอกล่างและหลังแขน',
  },
  {
    id: '00000000-0000-4000-8000-000000000008',
    name: 'Push-Up',
    nameTh: 'วิดพื้น',
    muscleGroup: 'chest',
    equipmentType: 'bodyweight',
    notes: 'ท่าพื้นฐาน Bodyweight สร้างความทนทานอกและแกนกลาง',
  },

  // --- PUSH: SHOULDERS & TRICEPS (ไหล่ & หลังแขน) ---
  {
    id: '00000000-0000-4000-8000-000000000009',
    name: 'Barbell Overhead Press',
    nameTh: 'โอเวอร์เฮดเพรสบาร์เบล (ดันไหล่ท่ายืน)',
    muscleGroup: 'shoulders',
    equipmentType: 'barbell',
    notes: 'ท่า Compound หลักพัฒนาหัวไหล่และแกนกลางลำตัว',
  },
  {
    id: '00000000-0000-4000-8000-000000000010',
    name: 'Seated Dumbbell Shoulder Press',
    nameTh: 'ดัมเบลโชลเดอร์เพรสท่านั่ง (ดันไหล่)',
    muscleGroup: 'shoulders',
    equipmentType: 'dumbbell',
    notes: 'เน้นไหล่หน้าและไหล่ข้างในท่านั่งพิงเบาะ',
  },
  {
    id: '00000000-0000-4000-8000-000000000011',
    name: 'Dumbbell Lateral Raise',
    nameTh: 'ดัมเบลแลทเทอรัลเรส (ยกไหล่ข้าง)',
    muscleGroup: 'shoulders',
    equipmentType: 'dumbbell',
    notes: 'สร้างความกว้างของหัวไหล่ด้านข้าง (Side Delts)',
  },
  {
    id: '00000000-0000-4000-8000-000000000012',
    name: 'Cable Lateral Raise',
    nameTh: 'เคเบิลแลทเทอรัลเรส (ดึงสายไหล่ข้าง)',
    muscleGroup: 'shoulders',
    equipmentType: 'cable',
    notes: 'ให้แรงตึงตั้งแต่จุดเริ่มต้นของการกางแขน',
  },
  {
    id: '00000000-0000-4000-8000-000000000013',
    name: 'Cable Triceps Pushdown',
    nameTh: 'เคเบิลไทรเซปพุชดาวน์ (กดสายหลังแขน)',
    muscleGroup: 'triceps',
    equipmentType: 'cable',
    notes: 'ล็อกศอกชิดลำตัว เน้นกล้ามเนื้อหลังแขน',
  },
  {
    id: '00000000-0000-4000-8000-000000000014',
    name: 'Overhead Cable Triceps Extension',
    nameTh: 'เคเบิลไทรเซปข้ามศีรษะ (ยืดหลังแขนมัดยาว)',
    muscleGroup: 'triceps',
    equipmentType: 'cable',
    notes: 'ยืด Long Head ของหลังแขนได้เต็มระยะ',
  },

  // --- PULL: BACK, REAR DELTS & BICEPS (หลัง & หน้าแขน) ---
  {
    id: '00000000-0000-4000-8000-000000000015',
    name: 'Pull-Up',
    nameTh: 'ดึงข้อ (พุลอัพ)',
    muscleGroup: 'back',
    equipmentType: 'bodyweight',
    notes: 'สร้างความกว้างของปีกหลัง (Lats) และหน้าแขน',
  },
  {
    id: '00000000-0000-4000-8000-000000000016',
    name: 'Lat Pulldown',
    nameTh: 'แลทพุลดาวน์ (ดึงสลิงปีกหลัง)',
    muscleGroup: 'back',
    equipmentType: 'cable',
    notes: 'ดึงบาร์ลงหาอกส่วนบน เน้นกล้ามเนื้อปีกหลัง',
  },
  {
    id: '00000000-0000-4000-8000-000000000017',
    name: 'Barbell Bent-Over Row',
    nameTh: 'บาร์เบลโรว์ (ก้มดึงบาร์เข้าหาตัว)',
    muscleGroup: 'back',
    equipmentType: 'barbell',
    notes: 'เพิ่มความหนาของหลังกลางและปีกหลัง',
  },
  {
    id: '00000000-0000-4000-8000-000000000018',
    name: 'Seated Cable Row',
    nameTh: 'ซีทเต็ดเคเบิลโรว์ (นั่งดึงสายเข้าลำตัว)',
    muscleGroup: 'back',
    equipmentType: 'cable',
    notes: 'บีบสะบักเข้าหากันเพื่อเน้นหลังส่วนกลาง',
  },
  {
    id: '00000000-0000-4000-8000-000000000019',
    name: 'One-Arm Dumbbell Row',
    nameTh: 'ดัมเบลโรว์แขนเดียว',
    muscleGroup: 'back',
    equipmentType: 'dumbbell',
    notes: 'แก้ปัญหาแรงดึงซ้าย-ขวาไม่เท่ากัน',
  },
  {
    id: '00000000-0000-4000-8000-000000000020',
    name: 'Chest-Supported Machine Row',
    nameTh: 'เครื่องโรว์มีเบาะพักอก',
    muscleGroup: 'back',
    equipmentType: 'machine',
    notes: 'ตัดภาระหลังล่าง โฟกัสหลังส่วนบนเต็มที่',
  },
  {
    id: '00000000-0000-4000-8000-000000000021',
    name: 'Cable Face Pull',
    nameTh: 'เคเบิลเฟซพุล (ดึงเชือกเข้าหาหน้า/ไหล่หลัง)',
    muscleGroup: 'shoulders',
    equipmentType: 'cable',
    notes: 'บริหารไหล่หลัง (Rear Delts) และความมั่นคงข้อไหล่',
  },
  {
    id: '00000000-0000-4000-8000-000000000022',
    name: 'Barbell Biceps Curl',
    nameTh: 'บาร์เบลเคิร์ล (พับแขนหน้าแขน)',
    muscleGroup: 'biceps',
    equipmentType: 'barbell',
    notes: 'ท่าหลักสร้างมวลกล้ามเนื้อหน้าแขน (Biceps)',
  },
  {
    id: '00000000-0000-4000-8000-000000000023',
    name: 'Incline Dumbbell Curl',
    nameTh: 'อินไคลน์ดัมเบลเคิร์ล (พับแขนบนเบาะเอียง)',
    muscleGroup: 'biceps',
    equipmentType: 'dumbbell',
    notes: 'ยืดหน้าแขนเต็มระยะในมุมหัวไหล่เปิดด้านหลัง',
  },
  {
    id: '00000000-0000-4000-8000-000000000024',
    name: 'Dumbbell Hammer Curl',
    nameTh: 'แฮมเมอร์เคิร์ล (พับแขนจับดัมเบลแนวตั้ง)',
    muscleGroup: 'biceps',
    equipmentType: 'dumbbell',
    notes: 'เน้น Brachialis และความหนาของท่อนแขน',
  },

  // --- LEGS & GLUTES (ขา & สะโพก) ---
  {
    id: '00000000-0000-4000-8000-000000000025',
    name: 'Barbell Back Squat',
    nameTh: 'บาร์เบลแบ็คสควอท',
    muscleGroup: 'quads',
    equipmentType: 'barbell',
    notes: 'ท่าหลักสร้างกำลังต้นขาด้านหน้า สะโพก และแกนกลาง',
  },
  {
    id: '00000000-0000-4000-8000-000000000026',
    name: 'Leg Press',
    nameTh: 'เครื่องเลกเพรส (ถีบขา)',
    muscleGroup: 'quads',
    equipmentType: 'machine',
    notes: 'อัด Volume ต้นขาได้อย่างมั่นคงโดยไม่โหลดกระดูกสันหลัง',
  },
  {
    id: '00000000-0000-4000-8000-000000000027',
    name: 'Bulgarian Split Squat',
    nameTh: 'บัลแกเรียนสปลิทสควอท (ย่อขาข้างเดียว)',
    muscleGroup: 'quads',
    equipmentType: 'dumbbell',
    notes: 'เน้นต้นขาหน้าและก้นทีละข้าง ลดความไม่สมดุล',
  },
  {
    id: '00000000-0000-4000-8000-000000000028',
    name: 'Leg Extension',
    nameTh: 'เครื่องเลกเอ็กซ์เทนชัน (เตะขาหน้า)',
    muscleGroup: 'quads',
    equipmentType: 'machine',
    notes: 'Isolation ต้นขาด้านหน้า (Quadriceps) โดยตรง',
  },
  {
    id: '00000000-0000-4000-8000-000000000029',
    name: 'Barbell Romanian Deadlift (RDL)',
    nameTh: 'โรมาเนียนเดดลิฟต์ (RDL เน้นแฮมสตริง/ก้น)',
    muscleGroup: 'hamstrings',
    equipmentType: 'barbell',
    notes: 'พับสะโพกยืดต้นขาด้านหลัง (Hamstrings) และสะโพก',
  },
  {
    id: '00000000-0000-4000-8000-000000000030',
    name: 'Seated Leg Curl',
    nameTh: 'เครื่องเลกเคิร์ลท่านั่ง (พับขาหลัง)',
    muscleGroup: 'hamstrings',
    equipmentType: 'machine',
    notes: 'บริหารต้นขาด้านหลังในมุมสะโพกงอ ยืดกล้ามเนื้อได้ดี',
  },
  {
    id: '00000000-0000-4000-8000-000000000031',
    name: 'Barbell Hip Thrust',
    nameTh: 'บาร์เบลฮิปทรัสต์ (ดันสะโพกเน้นก้น)',
    muscleGroup: 'glutes',
    equipmentType: 'barbell',
    notes: 'ท่าหลักพัฒนากล้ามเนื้อสะโพก (Glutes)',
  },
  {
    id: '00000000-0000-4000-8000-000000000032',
    name: 'Standing Calf Raise',
    nameTh: 'คาล์ฟเรสท่ายืน (เขย่งน่อง)',
    muscleGroup: 'calves',
    equipmentType: 'machine',
    notes: 'ยืดส้นเท้าลงสุดและเขย่งค้างเน้นกล้ามเนื้อน่อง',
  },

  // --- CORE (แกนกลางลำตัว & หน้าท้อง) ---
  {
    id: '00000000-0000-4000-8000-000000000033',
    name: 'Hanging Leg Raise',
    nameTh: 'โหนบาร์ยกขา (บริหารหน้าท้อง)',
    muscleGroup: 'core',
    equipmentType: 'bodyweight',
    notes: 'ม้วนเชิงกรานขึ้นเพื่อเน้นกล้ามเนื้อหน้าท้องส่วนล่าง',
  },
  {
    id: '00000000-0000-4000-8000-000000000034',
    name: 'Cable Crunch',
    nameTh: 'เคเบิลครันช์ (คุกเข่าก้มดึงเชือกหน้าท้อง)',
    muscleGroup: 'core',
    equipmentType: 'cable',
    notes: 'เพิ่มน้ำหนัก Progressive Overload ให้กล้ามเนื้อหน้าท้องได้ชัดเจน',
  },
] as const;
