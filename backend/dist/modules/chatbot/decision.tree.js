"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SYMPTOM_CLUSTERS = void 0;
exports.findMatchingCluster = findMatchingCluster;
exports.SYMPTOM_CLUSTERS = [
    {
        id: 'dermatologie',
        name: 'Affections cutanées et dermatologiques',
        specialty: 'Dermatologue',
        keywords: [
            'bouton',
            'plaques',
            'peau',
            'démangeaison',
            'eczéma',
            'psoriasis',
            'acné',
            'grain de beauté',
            'rougeur',
            'éruption',
            'rash',
            'skin',
            'itch',
            'جلد',
            'حبوب',
            'حكة',
        ],
        followUpQuestions: [
            {
                questionFr: "Depuis combien de temps observez-vous cette lésion cutanée ?",
                questionEn: "How long have you had this skin lesion?",
                questionAr: "منذ متى تلاحظ هذه الأعراض الجلدية؟",
                options: ['Moins de 48h', '1 à 2 semaines', 'Plus d’un mois'],
            },
        ],
        adviceFr: "Vos symptômes orientent principalement vers une consultation en dermatologie ou avec votre médecin traitant si les lésions sont récentes.",
        adviceEn: "Your symptoms suggest an appointment with a Dermatologist or your General Practitioner.",
        adviceAr: "تشير هذه الأعراض إلى استشارة طبيب أمراض جلدية أو طبيب عام.",
    },
    {
        id: 'cardiologie',
        name: 'Cardiologie & Hypertension',
        specialty: 'Cardiologue',
        keywords: [
            'palpitation',
            'coeur qui bat vite',
            'tachycardie',
            'tension',
            'hypertension',
            'essoufflement effort',
            'palpitations',
            'heartbeat',
            'خفقان',
            'ضغط الدم',
        ],
        followUpQuestions: [
            {
                questionFr: "Ces palpitations surviennent-elles au repos ou à l'effort physique ?",
                questionEn: "Do these palpitations occur at rest or during exertion?",
                questionAr: "هل يحدث الخفقان أثناء الراحة أم عند بذل مجهود؟",
                options: ['Au repos', 'À l’effort', 'Après un café ou stress'],
            },
        ],
        adviceFr: "Il est recommandé de consulter un cardiologue pour un électrocardiogramme (ECG) ou un bilan tensionnel.",
        adviceEn: "A consultation with a Cardiologist for an ECG or blood pressure check is recommended.",
        adviceAr: "يوصى باستشارة طبيب قلب لإجراء تخطيط للقلب أو فحص ضغط الدم.",
    },
    {
        id: 'ophtalmologie',
        name: 'Troubles visuels & Yeux',
        specialty: 'Ophtalmologue',
        keywords: [
            'oeil',
            'yeux',
            'vision',
            'flou',
            'baisse de vue',
            'conjonctivite',
            'yeux rouges',
            'eye',
            'blurred vision',
            'عين',
            'رؤية ضبابية',
        ],
        followUpQuestions: [
            {
                questionFr: "Ressentez-vous une douleur oculaire ou une baisse de vision brutale ?",
                questionEn: "Are you experiencing eye pain or sudden vision loss?",
                questionAr: "هل تشعر بألم في العين أو انخفاض مفاجئ في الرؤية؟",
                options: ['Gêne légère / Picotement', 'Baisse progressive', 'Douleur vive'],
            },
        ],
        adviceFr: "Un contrôle auprès d'un ophtalmologue est préconisé pour examiner le fond d'œil et l'acuité visuelle.",
        adviceEn: "An eye examination with an Ophthalmologist is advised.",
        adviceAr: "ينصح بإجراء فحص لدى طبيب عيون لفحص حدة البصر وقاع العين.",
    },
    {
        id: 'pediatrie',
        name: 'Pédiatrie & Santé infantile',
        specialty: 'Pédiatre',
        keywords: [
            'enfant',
            'bébé',
            'nourrisson',
            'poussée dentaire',
            'bronchiolite',
            'baby',
            'child',
            'toddler',
            'طفل',
            'رضيع',
        ],
        followUpQuestions: [
            {
                questionFr: "Quel est l'âge de l'enfant ?",
                questionEn: "What is the child's age?",
                questionAr: "ما هو عمر الطفل؟",
                options: ['Moins de 3 mois', '3 mois à 2 ans', 'Plus de 2 ans'],
            },
        ],
        adviceFr: "Pour les jeunes enfants et nourrissons, l'avis d'un pédiatre ou de votre médecin généraliste est recommandé.",
        adviceEn: "For infants and children, consulting a Pediatrician or General Practitioner is advised.",
        adviceAr: "بالنسبة للأطفال والرضع، ينصح باستشارة طبيب أطفال أو طبيب عام.",
    },
    {
        id: 'generaliste',
        name: 'Médecine générale & Symptômes courants',
        specialty: 'Médecin généraliste',
        keywords: [
            'fièvre',
            'toux',
            'rhume',
            'fatigue',
            'courbatures',
            'maux de tête',
            'mal de gorge',
            'grippe',
            'fever',
            'cough',
            'headache',
            'حمى',
            'سعال',
            'صداع',
        ],
        followUpQuestions: [
            {
                questionFr: "Avez-vous mesuré votre température corporelle ?",
                questionEn: "Have you taken your temperature?",
                questionAr: "هل قمت بقياس درجة حرارتك؟",
                options: ['Moins de 38°C', 'Entre 38°C et 39°C', 'Plus de 39°C'],
            },
        ],
        adviceFr: "Un rendez-vous avec un médecin généraliste permettra un examen clinique complet et une prescription adaptée.",
        adviceEn: "An appointment with a General Practitioner will allow a comprehensive physical exam.",
        adviceAr: "يتيح موعد مع طبيب عام إجراء فحص سريري كامل ووصف العلاج المناسب.",
    },
];
function findMatchingCluster(message) {
    const normalized = message.toLowerCase();
    for (const cluster of exports.SYMPTOM_CLUSTERS) {
        if (cluster.keywords.some((k) => normalized.includes(k))) {
            return cluster;
        }
    }
    return null;
}
