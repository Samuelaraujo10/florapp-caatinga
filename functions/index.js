/* eslint-env node */
const functions = require('firebase-functions');
const admin = require('firebase-admin');
const vision = require('@google-cloud/vision');

admin.initializeApp();

// O Firebase já injeta as credenciais de segurança automaticamente no ambiente Cloud Functions
const client = new vision.ImageAnnotatorClient();

exports.identificarPlanta = functions.https.onCall(async (data, context) => {
  try {
    // A imagem será enviada pelo aplicativo React em formato Base64 (texto)
    const imageBase64 = data.imagem;

    if (!imageBase64) {
      throw new functions.https.HttpsError('invalid-argument', 'Nenhuma imagem foi enviada.');
    }

    // Pedimos ao Vision para identificar "rótulos" (labels) do que tem na foto
    const [result] = await client.labelDetection({
      image: { content: imageBase64 },
    });

    const labels = result.labelAnnotations;

    // A IA retorna vários palpites. Aqui formatamos a resposta com a % de certeza.
    // Em um sistema real, aqui você cruzaria esses rótulos com o seu banco de dados MongoDB!
    
    return {
      sucesso: true,
      resultados: labels.map(label => ({
        nome: label.description, // Ex: "Spondias tuberosa"
        certeza: Math.round(label.score * 100) // Ex: 96%
      }))
    };

  } catch (error) {
    console.error("Erro ao identificar imagem:", error);
    throw new functions.https.HttpsError('internal', 'Falha ao processar a imagem com a IA.');
  }
});