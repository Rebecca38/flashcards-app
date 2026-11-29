import { useEffect, useState } from 'react';
import './DeckListPage.css';
import { callServer } from '../serverApi.js';
import { Link } from 'react-router-dom';
import PageHeader from './PageHeader.jsx';

function DeckListPage() {
  const [decks, setDecks] = useState([]);
  const [error, setError] = useState('');
  const [newDeckName, setNewDeckName] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadDecks() {
      try {
        const loadedDecks = await callServer('/decks');
        setDecks(loadedDecks);
      } catch (problem) {
        setError(problem.message);
      } finally {
        setIsLoading(false);
      }
    }
    loadDecks();
  }, []);

  async function handleAddDeck(event) {
    event.preventDefault();
    setError('');
    try {
      await callServer('/decks', 'POST', { name: newDeckName });
      const updatedDecks = await callServer('/decks');
      setDecks(updatedDecks);
      setNewDeckName('');
    } catch (problem) {
      setError(problem.message);
    }
  }

  async function handleDeleteDeck(deckId) {
    const deck = decks.find((d) => d.id === deckId);
    const confirmed = window.confirm(`Are you sure you want to delete the "${deck.name}" deck? This action cannot be undone.`);
    if (!confirmed) {
      return;
    }
    setError('');
    try {
      await callServer(`/decks/${deckId}`, 'DELETE');
      const updatedDecks = await callServer('/decks');
      setDecks(updatedDecks);
    } catch (problem) {
      setError(problem.message);
    }
  }

  return (
    <div className="deck-list-page">
      <PageHeader
        eyebrow="Your decks"
        title="Study decks"
        subtitle="Pick a deck to edit its cards or start a review."
      />
      <form onSubmit={handleAddDeck}>
        <label htmlFor="new-deck-name">New deck name</label>
        <div className="new-deck-row">
          <input
            id="new-deck-name"
            type="text"
            placeholder="For example: Web basics"
            value={newDeckName}
            onChange={(e) => setNewDeckName(e.target.value)}
          />
          <button type="submit">Add deck</button>
        </div>
      </form>
      {error && <p className="deck-list-error">{error}</p>}
      {!isLoading && !error && decks.length === 0 && (
        <div className="no-decks">
          <h2>No decks yet</h2>
          <p>Add your first deck above to start studying.</p>
        </div>
      )}
      <ul className="deck-list">
        {decks.map((deck) => (
          <li className="deck-row" key={deck.id}>
            <Link className="deck-name" to={`/decks/${deck.id}`}>
              {deck.name}
            </Link>
            <button
              type="button"
              className="delete-button"
              aria-label={`Delete ${deck.name}`}
              title="Delete deck"
              onClick={() => handleDeleteDeck(deck.id)}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 6h18" />
                <path d="M8 6V4h8v2" />
                <path d="M19 6l-1 14H6L5 6" />
                <path d="M10 11v6M14 11v6" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default DeckListPage;