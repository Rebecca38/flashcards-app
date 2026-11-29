import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { callServer } from '../serverApi.js';
import { Link } from 'react-router-dom';
import './DeckPage.css';
import PageHeader from './PageHeader.jsx';

const MAX_WORDS = 1000;

function DeckPage() {
  const { deckId } = useParams();
  const [deck, setDeck] = useState(null);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState('');
  const [generateFailed, setGenerateFailed] = useState(false);
  const [cards, setCards] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveFailed, setSaveFailed] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const [nameMessage, setNameMessage] = useState('');

  useEffect(() => {
    async function loadDeck() {
      try {
        const loadedDeck = await callServer(`/decks/${deckId}`);
        setDeck(loadedDeck);
        setCards(loadedDeck.cards);
        setSavedCount(loadedDeck.cards.length);
      } catch (problem) {
        setError(problem.message);
      }
    }
    loadDeck();
  }, [deckId]);

  const trimmedNotes = notes.trim();
  const wordCount = trimmedNotes === '' ? 0 : trimmedNotes.split(/\s+/).length;

  async function handleGenerate() {
    setGenerateError('');
    setGenerateFailed(false);

    if (notes.trim() === '') {
      setGenerateError('Paste your notes first.');
      return;
    }

    setIsGenerating(true);
    try {
      const result = await callServer('/generate', 'POST', { notes });
      setCards(result.cards);
    } catch (problem) {
      setGenerateError(problem.message);
      setGenerateFailed(true);
    } finally {
      setIsGenerating(false);
    }
  }

  function handleCardChange(index, field, newValue) {
    setCards(
      cards.map((card, cardIndex) => {
        if (cardIndex === index) {
          return { ...card, [field]: newValue };
        }
        return card;
      })
    );
  }

  async function handleSave() {
    setIsSaving(true);
    setSaveMessage('');
    setSaveFailed(false);
    try {
      await callServer(`/decks/${deckId}/cards`, 'POST', { cards });
      setSaveMessage('Deck saved.');
      setSavedCount(cards.length);
    } catch (problem) {
      console.error(problem.message);
      setSaveMessage('Could not save your deck. Please try again.');
      setSaveFailed(true);
    } finally {
      setIsSaving(false);
    }
  }

  function startEditingName() {
    setNameDraft(deck.name);
    setNameMessage('');
    setIsEditingName(true);
  }

  function cancelEditingName() {
    setIsEditingName(false);
    setNameMessage('');
  }

  async function handleRename() {
    const newName = nameDraft.trim();

    if (newName === '') {
      setNameMessage('Please give your deck a name.');
      return;
    }
    if (newName.length > 100) {
      setNameMessage('Deck name must be 100 characters or less.');
      return;
    }
    if (newName === deck.name) {
      setIsEditingName(false);
      return;
    }

    setIsRenaming(true);
    setNameMessage('');
    try {
      const renamed = await callServer(`/decks/${deckId}`, 'PATCH', { name: newName });
      setDeck({ ...deck, name: renamed.name });
      setIsEditingName(false);
      setNameMessage('Renamed.');
    } catch (problem) {
      console.error(problem.message);
      setNameMessage('Could not rename your deck. Please try again.');
    } finally {
      setIsRenaming(false);
    }
  }

  if (error) {
    return <p>{error}</p>;
  }

  if (!deck) {
    return <p>Loading...</p>;
  }

  return (
    <div className="deck-page">
      <PageHeader
        eyebrow="Deck"
        title={
          isEditingName ? (
            <span className="rename-form">
              <input
                className="rename-input"
                aria-label="Deck name"
                value={nameDraft}
                maxLength={100}
                autoFocus
                disabled={isRenaming}
                onChange={(event) => setNameDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') handleRename();
                  if (event.key === 'Escape') cancelEditingName();
                }}
              />
              <button
                type="button"
                className="rename-save"
                aria-label="Save name"
                onClick={handleRename}
                disabled={isRenaming}
              >
                ✓
              </button>
              <button
                type="button"
                className="rename-cancel"
                aria-label="Cancel"
                onClick={cancelEditingName}
                disabled={isRenaming}
              >
                ✕
              </button>
            </span>
          ) : (
            <button type="button" className="title-button" onClick={startEditingName}>
              {deck.name}
            </button>
          )
        }
        subtitle={nameMessage}
        badge={`${cards.length} ${cards.length === 1 ? 'card' : 'cards'}`}
        afterBadge={
          !isEditingName && (
            <button
              type="button"
              className="pencil-button"
              aria-label="Rename deck"
              onClick={startEditingName}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
            </button>
          )
        }
        actions={
          savedCount > 0 && (
            <Link to={`/decks/${deckId}/review`} className="start-review-button">
              Start review
            </Link>
          )
        }
      />

      <label htmlFor="notes-box">Paste your notes</label>
      <textarea
        id="notes-box"
        rows="10"
        cols="60"
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        placeholder="Paste your study notes here..."
      />
      <p>
        {wordCount} / {MAX_WORDS} words
      </p>

      <button type="button" onClick={handleGenerate} disabled={isGenerating}>
        {isGenerating ? 'Generating...' : generateFailed ? 'Try again' : 'Generate cards'}
      </button>

      {generateError && <p>{generateError}</p>}

      {cards.length > 0 && (
        <div>
          <h2>Cards</h2>
          {cards.map((card, index) => (
            <div className="card-box" key={index}>
              <span className="card-number">{index + 1}</span>
              <div className="card-fields">
                <div className="card-field">
                  <textarea
                    rows="3"
                    aria-label="Question"
                    value={card.question}
                    onChange={(event) => handleCardChange(index, 'question', event.target.value)}
                  />
                  <span className="card-field-label">Question</span>
                </div>
                <div className="card-field">
                  <textarea
                    rows="3"
                    aria-label="Answer"
                    value={card.answer}
                    onChange={(event) => handleCardChange(index, 'answer', event.target.value)}
                  />
                  <span className="card-field-label">Answer</span>
                </div>
              </div>
            </div>
          ))}
          <div className="save-bar">
            <button type="button" onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Saving...' : saveFailed ? 'Try again' : 'Save deck'}
            </button>
            {saveMessage && <p>{saveMessage}</p>}
          </div>
        </div>
      )}

    </div>
  );
}

export default DeckPage;