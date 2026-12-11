import montysMenu from '../menu.json' with { type: 'json' };
import juniperCafeMenu from '../clients/juniper-cafe/menu.json' with { type: 'json' };
import restaurantTemplateMenu from '../clients/_restaurant-template/menu.json' with { type: 'json' };

const clientMenus = Object.freeze({
  montys: montysMenu,
  'juniper-cafe': juniperCafeMenu,
  'restaurant-template': restaurantTemplateMenu,
});

export function getClientMenu(clientId) {
  const menu = clientMenus[clientId];
  if (!menu) throw new Error(`Unknown restaurant client "${clientId}". Choose a registered deployment client.`);
  return menu;
}
