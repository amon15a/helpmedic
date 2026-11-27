import { checkEmergencyRedFlags } from '../src/modules/chatbot/emergency.rules';
import { chatbotService } from '../src/modules/chatbot/chatbot.service';

describe('Module 4 - Chatbot d\'Orientation Médicale & Détection Urgences', () => {
  it('détecte immédiatement les signaux d\'urgence vitale pour AVC (FAST)', () => {
    const result = checkEmergencyRedFlags("J'ai le visage déformé et le bras engourdi depuis 10 minutes");
    expect(result.isEmergency).toBe(true);
    expect(result.category).toContain('AVC');
    expect(result.emergencyInstructions.fr).toContain('15 (SAMU)');
  });

  it('détecte immédiatement une douleur thoracique aiguë évocatrice d\'infarctus', () => {
    const result = checkEmergencyRedFlags("Je ressens une forte oppression dans la poitrine irradiant vers le bras gauche");
    expect(result.isEmergency).toBe(true);
    expect(result.category).toContain('Infarctus');
    expect(result.emergencyInstructions.fr).toContain('112');
  });

  it('détecte une détresse respiratoire aiguë ou un étouffement', () => {
    const result = checkEmergencyRedFlags("Mon conjoint est en détresse respiratoire et a les lèvres bleues");
    expect(result.isEmergency).toBe(true);
    expect(result.category).toContain('Détresse respiratoire');
  });

  it('fournit systématiquement un avertissement légal à l\'initialisation de la session', async () => {
    const sessionData = await chatbotService.initSession({
      consentGiven: true,
      language: 'fr',
    });

    expect(sessionData.disclaimer).toBeDefined();
    expect(sessionData.disclaimer).toContain('AVERTISSEMENT LÉGAL');
    expect(sessionData.disclaimer).toContain('ne constitue JAMAIS un diagnostic');
    expect(sessionData.disclaimer).toContain('15 ou le 112');
  });

  it('oriente vers un dermatologue pour des symptômes de plaques cutanées', async () => {
    const sessionData = await chatbotService.initSession({
      consentGiven: true,
      language: 'fr',
    });

    const response = await chatbotService.processMessage({
      sessionToken: sessionData.session.session_token,
      userMessage: "J'ai des plaques rouges et des démangeaisons sur les bras depuis 3 jours",
    });

    expect(response.isEmergency).toBe(false);
    expect(response.recommendedSpecialty).toBe('Dermatologue');
    expect(response.botMessage.content).toContain('dermatologie');
  });

  it('oriente vers un cardiologue pour des palpitations au repos', async () => {
    const sessionData = await chatbotService.initSession({
      consentGiven: true,
      language: 'fr',
    });

    const response = await chatbotService.processMessage({
      sessionToken: sessionData.session.session_token,
      userMessage: "J'ai des palpitations et le coeur qui bat vite au repos",
    });

    expect(response.isEmergency).toBe(false);
    expect(response.recommendedSpecialty).toBe('Cardiologue');
  });
});
