"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkEmergencyRedFlags = checkEmergencyRedFlags;
const EMERGENCY_PATTERNS = [
    // 1. AVC / Signes FAST (Visage, Bras, Parole)
    {
        category: 'AVC (Accident Vasculaire Cérébral)',
        regex: /\b(avc|faiblesse visage|visage déformé|bras engourdi|paralysie|difficulté à parler|trouble de l'élocution|perte soudaine de la vue|stroke|facial droop|arm weakness|speech difficulty|شلل|تخدر في الوجه|صعوبة في الكلام)\b/i,
    },
    // 2. Infarctus du myocarde / Douleur thoracique
    {
        category: 'Infarctus / Urgence cardiaque',
        regex: /\b(douleur thoracique|douleur poitrine|oppression poitrine|serrement thorax|bras gauche|mâchoire|infarctus|chest pain|heart attack|crise cardiaque|ألم في الصدر|أزمة قلبية|وجع في الصدر)\b/i,
    },
    // 3. Détresse respiratoire aiguë
    {
        category: 'Détresse respiratoire',
        regex: /\b(étouffement|détresse respiratoire|impossible de respirer|asphyxie|lèvres bleues|cyanose|severe dyspnea|choking|gasping|cannot breathe|اختناق|صعوبة بالغة في التنفس|زرقة الشفاه)\b/i,
    },
    // 4. Hémorragie massive / Traumatisme sévère
    {
        category: 'Hémorragie massive',
        regex: /\b(hémorragie|saignement abondant|perte de sang massive|plaie par balle|couteau|massive bleeding|severe hemorrhage|نزيف حاد|فقدان كميات كبيرة من الدم)\b/i,
    },
    // 5. Choc anaphylactique / Allergie sévère
    {
        category: 'Choc anaphylactique',
        regex: /\b(choc anaphylactique|œdème de quincke|oedème de quincke|gorge qui gonfle|piqûre guêpe allergie|anaphylaxis|throat swelling|تورم في الحلق|صدمة تحسسية)\b/i,
    },
    // 6. Perte de conscience / Coma
    {
        category: 'Perte de conscience',
        regex: /\b(inconscient|perte de connaissance|coma|ne répond plus|évanoui sans réaction|unconscious|fainted not waking up|فقدان الوعي|غيبوبة|لا يستجيب)\b/i,
    },
    // 7. Convulsions prolongées
    {
        category: 'Crise convulsive prolongée',
        regex: /\b(convulsions|crise d'épilepsie qui ne s'arrête pas|seizure lasting|تشنجات مستمرة)\b/i,
    },
];
function checkEmergencyRedFlags(userMessage) {
    const normalized = userMessage.toLowerCase();
    for (const pattern of EMERGENCY_PATTERNS) {
        if (pattern.regex.test(normalized)) {
            return {
                isEmergency: true,
                triggerKeyword: pattern.category,
                category: pattern.category,
                emergencyInstructions: {
                    fr: `🚨 URGENCE VITALE POTENTIELLE DÉTECTÉE (${pattern.category}) :
Composez IMMÉDIATEMENT le 15 (SAMU) ou le 112 (Numéro européen d'urgence).
- Ne prenez pas le volant vous-même.
- Placez la personne au repos (Position Latérale de Sécurité si inconsciente qui respire).
- Restez en ligne avec le régulateur médical du SAMU.`,
                    en: `🚨 POTENTIAL LIFE-THREATENING EMERGENCY DETECTED (${pattern.category}):
Call 15 (SAMU) or 112 (European Emergency Number) IMMEDIATELY.
- Do not drive yourself.
- Rest in a comfortable position (Recovery position if unconscious and breathing).
- Follow the medical dispatcher's instructions.`,
                    ar: `🚨 تم رصد حالة طوارئ حيوية محتملة (${pattern.category}):
اتصل فوراً برقم الطوارئ 15 (SAMU) أو 112.
- لا تقم بقيادة السيارة بنفسك.
- ابق هادئاً وضع المصاب في وضعية آمنة.
- اتبع تعليمات الطبيب المنظم للإسعاف.`,
                },
            };
        }
    }
    return {
        isEmergency: false,
        emergencyInstructions: { fr: '', en: '', ar: '' },
    };
}
