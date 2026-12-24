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

  // --- HOME & BODYWEIGHT EXERCISES (035-052) ---
  {
    id: '00000000-0000-4000-8000-000000000035',
    name: 'Bodyweight Squat',
    nameTh: 'สควอทน้ำหนักตัว (มือเปล่า)',
    muscleGroup: 'quads',
    equipmentType: 'bodyweight',
    notes: 'ย่อสะโพกลงช้าๆ 3 วินาที บริหารต้นขาและสะโพกโดยไม่ต้องใช้อุปกรณ์',
  },
  {
    id: '00000000-0000-4000-8000-000000000036',
    name: 'Glute Bridge',
    nameTh: 'บริดจ์ดันสะโพกนอนพื้น (ปั้นก้นมือเปล่า)',
    muscleGroup: 'glutes',
    equipmentType: 'bodyweight',
    notes: 'นอนหงายชันเข่า ดันสะโพกขึ้นแล้วบีบก้นค้าง 2 วินาที',
  },
  {
    id: '00000000-0000-4000-8000-000000000037',
    name: 'Single-Leg Glute Bridge',
    nameTh: 'ดันสะโพกขาเดียว (ปั้นก้นเข้มข้นที่บ้าน)',
    muscleGroup: 'glutes',
    equipmentType: 'bodyweight',
    notes: 'เพิ่มโหลดให้กล้ามเนื้อก้นทีละข้างได้หนักขึ้นแม้มือเปล่า',
  },
  {
    id: '00000000-0000-4000-8000-000000000038',
    name: 'Reverse Lunge',
    nameTh: 'ก้าวถอยย่อขา (รีเวิร์สลันจ์กระชับขา-ก้น)',
    muscleGroup: 'quads',
    equipmentType: 'bodyweight',
    notes: 'เซฟหัวเข่าและช่วยปั้นทรงขากับสะโพกให้เฟิร์มกระชับ',
  },
  {
    id: '00000000-0000-4000-8000-000000000039',
    name: 'Pike Push-Up',
    nameTh: 'วิดพื้นยกสะโพกสูง (ปั้นหัวไหล่มือเปล่า)',
    muscleGroup: 'shoulders',
    equipmentType: 'bodyweight',
    notes: 'สร้างกล้ามเนื้อหัวไหล่ด้านหน้าและข้างที่บ้านแทนการยกดัมเบล',
  },
  {
    id: '00000000-0000-4000-8000-000000000040',
    name: 'Diamond Push-Up',
    nameTh: 'วิดพื้นมือชิด (เน้นหลังแขนและอกใน)',
    muscleGroup: 'triceps',
    equipmentType: 'bodyweight',
    notes: 'วางมือชิดเป็นรูปเพชร เน้นกระชับหลังแขนและร่องอก',
  },
  {
    id: '00000000-0000-4000-8000-000000000041',
    name: 'Wide Grip Push-Up',
    nameTh: 'วิดพื้นกางแขนกว้าง (เน้นอกและไหล่)',
    muscleGroup: 'chest',
    equipmentType: 'bodyweight',
    notes: 'กางมือออกกว้างกว่าหัวไหล่เล็กน้อยเพื่อโฟกัสกล้ามเนื้ออกเต็มที่',
  },
  {
    id: '00000000-0000-4000-8000-000000000042',
    name: 'Superman Back Squeeze',
    nameTh: 'นอนคว่ำยกอกบีบสะบัก (บริหารหลังมือเปล่า)',
    muscleGroup: 'back',
    equipmentType: 'bodyweight',
    notes: 'เสริมแผ่นหลังและบุคลิกไหล่ผายแม้อยู่บ้านไม่มีบาร์โหน',
  },
  {
    id: '00000000-0000-4000-8000-000000000043',
    name: 'Prone Towel Lat Pull',
    nameTh: 'นอนคว่ำดึงผ้าขนหนูเกร็งปีกหลัง (สร้างทรง V มือเปล่า)',
    muscleGroup: 'back',
    equipmentType: 'bodyweight',
    notes: 'จับผ้าขนหนูดึงเข้าหาอกพร้อมเกร็งปีกหลังจำลองท่า Lat Pulldown ที่บ้าน',
  },
  {
    id: '00000000-0000-4000-8000-000000000044',
    name: 'Plank',
    nameTh: 'แพลงก์ล็อกแกนกลางลำตัว',
    muscleGroup: 'core',
    equipmentType: 'bodyweight',
    notes: 'เกร็งหน้าท้องและก้นให้ลำตัวตรง เสริมแกนกลางและเอวกระชับ',
  },
  {
    id: '00000000-0000-4000-8000-000000000045',
    name: 'Bicycle Crunch',
    nameTh: 'ปั่นจักรยานอากาศ (เน้นซิกแพค & ร่อง 11)',
    muscleGroup: 'core',
    equipmentType: 'bodyweight',
    notes: 'บิดศอกแตะเข่าสลับซ้าย-ขวาช้าๆ เก็บร่องหน้าท้องด้านข้าง',
  },
  {
    id: '00000000-0000-4000-8000-000000000046',
    name: 'Bodyweight Calf Raise',
    nameTh: 'เขย่งน่องน้ำหนักตัวที่บ้าน',
    muscleGroup: 'calves',
    equipmentType: 'bodyweight',
    notes: 'ยืนเขย่งปลายเท้าบนพื้นหรือขอบบันไดขึ้นสุดลงสุด',
  },
  {
    id: '00000000-0000-4000-8000-000000000047',
    name: 'Dumbbell Goblet Squat',
    nameTh: 'ดัมเบลก็อบเล็ตสควอท (อุ้มดัมเบลสควอท)',
    muscleGroup: 'quads',
    equipmentType: 'dumbbell',
    notes: 'ถือดัมเบลแนบอกแล้วย่อสควอท ทำที่บ้านได้ปลอดภัยและตรงจุด',
  },
  {
    id: '00000000-0000-4000-8000-000000000048',
    name: 'Dumbbell Romanian Deadlift',
    nameTh: 'ดัมเบล RDL (พับสะโพกเน้นก้นและแฮมสตริง)',
    muscleGroup: 'hamstrings',
    equipmentType: 'dumbbell',
    notes: 'ถือดัมเบลสองข้างพับสะโพกไปด้านหลัง ปั้นก้นและต้นขาหลังที่บ้าน',
  },
  {
    id: '00000000-0000-4000-8000-000000000049',
    name: 'Dumbbell Hip Thrust',
    nameTh: 'ดันสะโพกวางดัมเบลหน้าตัก (ปั้นก้นที่บ้าน)',
    muscleGroup: 'glutes',
    equipmentType: 'dumbbell',
    notes: 'พิงหลังส่วนบนกับโซฟาหรือเตียง วางดัมเบลบนตักแล้วดันสะโพก',
  },
  {
    id: '00000000-0000-4000-8000-000000000050',
    name: 'Dumbbell Floor Press',
    nameTh: 'นอนพื้นดันดัมเบลบริหารอก (ไม่ต้องมีม้านั่ง)',
    muscleGroup: 'chest',
    equipmentType: 'dumbbell',
    notes: 'นอนหงายบนพื้นหรือเสื่อโยคะแล้วดันดัมเบลขึ้นเหนืออก',
  },
  {
    id: '00000000-0000-4000-8000-000000000051',
    name: 'Resistance Band Row',
    nameTh: 'ดึงยางยืดบริหารแผ่นหลังและปีกหลัง',
    muscleGroup: 'back',
    equipmentType: 'other',
    notes: 'คล้องยางยืดกับเสาหรือฝ่าเท้าแล้วดึงบีบสะบักสร้างทรงหลัง',
  },
  {
    id: '00000000-0000-4000-8000-000000000052',
    name: 'Resistance Band Lateral Raise',
    nameTh: 'ดึงยางยืดยกไหล่ข้าง (สร้างไหล่กว้างที่บ้าน)',
    muscleGroup: 'shoulders',
    equipmentType: 'other',
    notes: 'เหยียบยางยืดแล้วกางแขนออกด้านข้าง เพิ่มความกว้างหัวไหล่',
  },
] as const;
