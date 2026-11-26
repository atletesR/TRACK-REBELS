import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fetchNews, normalizeAdminCommunity, normalizeAdminNewsItem, normalizeEvent, normalizeNewsItem, normalizeCoach } from './api';

describe('API data normalization', () => {
  it('maps backend event data to the frontend event shape', () => {
    const event = normalizeEvent({
      id: 'evt-1',
      title: 'Carrera de Atletismo',
      date: '15 OCT 2026',
      location: 'CDMX',
      description: 'Evento de prueba',
      price: '$500',
      image: 'https://example.com/evt.jpg',
      isFeatured: true,
      featuredBadge: 'DESTACADO',
      isInscribed: false,
      attendeesCount: '+2K',
      attendeeAvatars: ['a', 'b'],
      spotsBadge: 'ÚLTIMOS CUPOS',
    });

    assert.equal(event.title, 'Carrera de Atletismo');
    assert.equal(event.isFeatured, true);
    assert.equal(event.price, '$500');
  });

  it('maps backend news data to the frontend shape', () => {
    const news = normalizeNewsItem({
      id: 'n-1',
      title: 'Nueva prueba',
      subtitle: 'Todo listo',
      category: 'ATLETISMO',
      categoryColor: '#171717',
      image: 'https://example.com/news.jpg',
    });

    assert.equal(news.category, 'ATLETISMO');
    assert.equal(news.subtitle, 'Todo listo');
  });

  it('keeps optional admin news images empty instead of substituting a demo image', () => {
    const news = normalizeAdminNewsItem({
      id: 'n-empty',
      title: 'Aviso',
      subtitle: 'Sin imagen',
      category: 'ATLETISMO',
      image: null,
    });

    assert.equal(news.image, '');
  });

  it('keeps optional admin community images empty instead of substituting a demo image', () => {
    const community = normalizeAdminCommunity({
      id: 'c-empty',
      name: 'Grupo local',
      discipline: 'Running',
      image: null,
    });

    assert.equal(community.image, '');
  });

  it('keeps an empty API news list empty instead of restoring demo news', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response('[]', { status: 200 });

    try {
      assert.deepEqual(await fetchNews(), []);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('maps backend coach data to the frontend shape', () => {
    const coach = normalizeCoach({
      id: 'c-1',
      name: 'Ana López',
      specialty: 'Velocidad',
      rating: 4.9,
      experienceYears: 7,
      image: 'https://example.com/coach.jpg',
      isFeatured: true,
      isVerified: true,
      disciplines: ['Atletismo', 'Fuerza'],
      bio: 'Entrenadora',
    });

    assert.equal(coach.name, 'Ana López');
    assert.deepEqual(coach.disciplines, ['Atletismo', 'Fuerza']);
    assert.equal(coach.isVerified, true);
  });
});
