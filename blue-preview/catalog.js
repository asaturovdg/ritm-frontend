import { addMonths, format } from 'date-fns';

export const api = 'https://ritmevents.ru/api/v1';

async function read(path, token, signal) {
  const response = await fetch(api + path, { headers: { Authorization: `Bearer ${token}` }, signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function readCalendar(userId, token, signal) {
  const userPath = `/users/${userId}`;
  const requests = ['/saved-events', '/calendar-events', '/calendars'];
  const [saved, synced, calendars] = await Promise.all(
    requests.map((path) => read(userPath + path, token, signal).catch(() => null)),
  );
  return { saved, synced, calendars };
}

function externalUrl(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export async function loadCatalog(token, userId, signal) {
  const now = new Date();
  const period = {
    date_from: format(now, 'yyyy-MM-dd'),
    date_to: format(addMonths(now, 3), 'yyyy-MM-dd'),
  };
  const eventsQuery = new URLSearchParams({ ...period, limit: '50', sort: 'date' });
  const welcomeQuery = new URLSearchParams({
    ...period,
    city: 'Санкт-Петербург',
    limit: '3',
    sort: 'importance',
  });
  const [catalog, featured, personal, welcome, calendar] = await Promise.all([
    read(`/events?${eventsQuery}`, token, signal),
    read('/featured', token, signal),
    read(`/users/${userId}/collections`, token, signal),
    read(`/events?${welcomeQuery}`, token, signal),
    readCalendar(userId, token, signal),
  ]);
  const events = [];
  const indices = new Map();

  function indexEvents(items = []) {
    return items.flatMap((item) => {
      if (item.id == null) return [];
      if (!indices.has(item.id)) {
        const cities = item.city ?? [];
        indices.set(item.id, events.length);
        events.push({
          title: item.title,
          type: item.event_type?.join(', '),
          startDate: item.start_date || null,
          endDate: item.end_date || null,
          time: item.start_time?.slice(0, 5),
          city: cities.filter((city) => city !== 'Онлайн').join(', '),
          online: cities.includes('Онлайн'),
          participation: item.participation_type,
          topic: item.track?.join(', '),
          description: item.description,
          url: externalUrl(item.event_url) || externalUrl(item.registration_url),
        });
      }
      return [indices.get(item.id)];
    });
  }

  const eventIds = indexEvents(catalog.items);
  const welcomeIds = indexEvents(welcome.items).slice(0, 3);
  const recommendations = [
    ['Что-то для тебя', featured.for_you],
    ['Главное за месяц', featured.top_month],
    ['Открывая Сбер', featured.sber],
  ].flatMap(([name, group]) => (group?.items?.length ? [[name, indexEvents(group.items)]] : []));
  const personalCollections = await Promise.all(
    personal.map(async (group) => {
      const data = group.event_count ? await read(`/collections/${group.id}`, token, signal) : null;
      return [group.name, indexEvents(data?.events)];
    }),
  );
  const savedEventIds = [...new Set((calendar.saved ?? []).map((item) => item.event_id))];
  const missingIds = savedEventIds.filter((id) => !indices.has(id));
  let calendarEventsAvailable = Array.isArray(calendar.saved);
  for (let offset = 0; offset < missingIds.length; offset += 100) {
    const query = new URLSearchParams(missingIds.slice(offset, offset + 100).map((id) => ['ids', id]));
    try {
      indexEvents(await read(`/events/by-ids?${query}`, token, signal));
    } catch (error) {
      if (signal.aborted) throw error;
      calendarEventsAvailable = false;
    }
  }
  const syncedProviders = new Map();
  for (const record of calendar.synced ?? []) {
    if (record.sync_status !== 'synced') continue;
    const index = indices.get(record.event_id);
    if (index == null) continue;
    const providers = syncedProviders.get(index) ?? [];
    syncedProviders.set(index, [...new Set([...providers, record.provider])]);
  }
  const connectedProviders = Array.isArray(calendar.calendars)
    ? [
        ...new Set(
          calendar.calendars
            .filter((item) => item.is_active && ['google', 'yandex'].includes(item.provider))
            .map((item) => item.provider),
        ),
      ]
    : null;
  return {
    events,
    eventIds,
    welcomeIds,
    savedIds: savedEventIds.flatMap((id) => (indices.has(id) ? [indices.get(id)] : [])),
    syncedProviders,
    connectedProviders,
    calendarEventsAvailable,
    syncAvailable: Array.isArray(calendar.synced),
    collections: [...recommendations, ...personalCollections],
    recommendedIds: recommendations.map((_, i) => i),
    personalIds: personalCollections.map((_, i) => recommendations.length + i),
  };
}
