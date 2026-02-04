const destinations = {
  cagliari: {
    label: 'Cagliari & Sud',
    hotel: 180,
    activities: 65,
    meals: 45,
    extras: 25,
  },
  alghero: {
    label: 'Alghero & Nord-Ouest',
    hotel: 160,
    activities: 60,
    meals: 45,
    extras: 20,
  },
  'costa-smeralda': {
    label: 'Costa Smeralda',
    hotel: 240,
    activities: 90,
    meals: 60,
    extras: 40,
  },
  orgosolo: {
    label: 'Orgosolo & Supramonte',
    hotel: 140,
    activities: 70,
    meals: 40,
    extras: 20,
  },
  maddalena: {
    label: 'La Maddalena',
    hotel: 210,
    activities: 85,
    meals: 55,
    extras: 35,
  },
};

const transportPrices = {
  vol: { label: 'Vol A/R', price: 220 },
  voiture: { label: 'Voiture (7 jours + essence)', price: 380 },
  train: { label: 'Train + ferry', price: 140 },
};

const form = document.getElementById('budget-form');
const totalElement = document.getElementById('total');
const breakdownElement = document.getElementById('breakdown');
const statusElement = document.getElementById('status');

const formatCurrency = (value) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(value);

const calculateBudget = () => {
  const destinationKey = document.getElementById('destination').value;
  const travellers = Number.parseInt(document.getElementById('travellers').value, 10);
  const days = Number.parseInt(document.getElementById('days').value, 10);
  const target = Number.parseInt(document.getElementById('target').value, 10);
  const transport = document.querySelector('input[name="transport"]:checked').value;

  const destination = destinations[destinationKey];
  const transportCost = transportPrices[transport].price * travellers;
  const hotelCost = destination.hotel * days * travellers;
  const activitiesCost = destination.activities * days * travellers;
  const mealsCost = destination.meals * days * travellers;
  const extrasCost = destination.extras * days * travellers;
  const total = transportCost + hotelCost + activitiesCost + mealsCost + extrasCost;

  breakdownElement.innerHTML = '';
  const lines = [
    [transportPrices[transport].label, transportCost],
    ['Hébergement', hotelCost],
    ['Activités & loisirs', activitiesCost],
    ['Restauration', mealsCost],
    ['Extras locaux', extrasCost],
  ];

  lines.forEach(([label, amount]) => {
    const line = document.createElement('li');
    line.innerHTML = `<span>${label}</span><strong>${formatCurrency(amount)}</strong>`;
    breakdownElement.appendChild(line);
  });

  totalElement.textContent = formatCurrency(total);

  if (total <= target) {
    statusElement.textContent = 'Optimisé';
    statusElement.style.color = '#0e7c86';
  } else if (total <= target * 1.15) {
    statusElement.textContent = 'Ajustable';
    statusElement.style.color = '#f4b400';
  } else {
    statusElement.textContent = 'Au-dessus du budget';
    statusElement.style.color = '#d14f3f';
  }
};

form.addEventListener('submit', (event) => {
  event.preventDefault();
  calculateBudget();
});

document.querySelectorAll('input, select').forEach((input) => {
  input.addEventListener('change', calculateBudget);
});

calculateBudget();
