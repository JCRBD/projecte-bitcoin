// Aquest codi s'executa al servidor de Vercel.

export default async function handler(req, res) {
  try {
    // 1. Inicia les dues peticions a les APIs externes alhora.
    // Aquestes peticions són de servidor a servidor, per tant, molt ràpides.
    const [priceResponse, fearResponse] = await Promise.all([
      fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true'),
      fetch('https://api.alternative.me/fng/?limit=1')
    ]);

    // Comprova si les respostes són correctes.
    if (!priceResponse.ok || !fearResponse.ok) {
      // Si alguna falla, llença un error que serà capturat pel bloc catch.
      throw new Error('Una de les APIs externes no ha respost correctament.');
    }

    // 2. Extreu les dades en format JSON.
    const priceData = await priceResponse.json();
    const fearData = await fearResponse.json();

    // 3. Combina les dades en un únic objecte JSON, net i ordenat.
    const combinedData = {
      bitcoinPrice: {
        price: priceData.bitcoin.usd,
        change24h: priceData.bitcoin.usd_24h_change
      },
      fearGreedIndex: {
        value: parseInt(fearData.data[0].value, 10),
        classification: fearData.data[0].value_classification
      },
      timestamp: new Date().toISOString() // La data i hora exactes de quan es van obtenir les dades.
    };
    
    // 4. AFEGIR CAPÇALERES DE CAU (LA PART MÉS IMPORTANT PER A LA VELOCITAT!)
    // Aquesta línia indica a Vercel i als navegadors que guardin aquesta resposta durant 60 segons.
    // 's-maxage=60': La cau de Vercel (CDN) guarda la resposta 60s. Totes les peticions durant aquest temps reben la dada guardada a l'instant.
    // 'stale-while-revalidate': Permet servir una dada antiga mentre es refresca en segon pla, evitant esperes.
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate');

    // 5. Envia la resposta unificada amb un codi d'èxit (200).
    res.status(200).json(combinedData);

  } catch (error) {
    // Si hi ha qualsevol error durant el procés, s'informa a la consola del servidor.
    console.error(error);
    // I s'envia una resposta d'error al client.
    res.status(500).json({ message: 'Error en obtenir les dades del mercat.' });
  }
}