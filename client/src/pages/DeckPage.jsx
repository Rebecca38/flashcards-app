import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { callServer } from '../serverApi.js';
import { Link } from 'react-router-dom';
import './DeckPage.css';
import PageHeader from './PageHeader.jsx';

const MAX_WORDS = 1000;
const MAX_CARDS = 50;

function DeckPage() {
  const { deckId } = useParams();
  const [deck, setDeck] = useState(null);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState('');
  const [generateFailed, setGenerateFailed] = useState(false);
  const [cards, setCards] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [savedCount, setSavedCount] = useState(0);
  const [hasUnsavedEdit, setHasUnsavedEdit] = useState(false);
  const saveQueue = useRef(Promise.resolve());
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
      const allCards = [...cards, ...result.cards];
      if (allCards.length > MAX_CARDS) {
        setGenerateError(`A deck can have up to ${MAX_CARDS} cards. Delete some cards first.`);
        return;
      }
      setCards(allCards);
      saveCards(allCards);
    } catch (problem) {
      setGenerateError(problem.message);
      setGenerateFailed(true);
    } finally {
      setIsGenerating(false);
    }
  }

  function handleCardChange(index, field, newValue) {
    setHasUnsavedEdit(true);
    setCards(
      cards.map((card, cardIndex) => {
        if (cardIndex === index) {
          return { ...card, [field]: newValue };
        }
        return card;
      })
    );
  }

  function handleDeleteCard(index) {
    const remainingCards = cards.filter((card, cardIndex) => cardIndex !== index);
    setHasUnsavedEdit(false);
    setCards(remainingCards);
    saveCards(remainingCards);
  }

  function handleAddCard() {
    if (cards.length >= MAX_CARDS) {
      return;
    }
    setCards([...cards, { question: '', answer: '' }]);
  }

  function handleInsertCard(index) {
    if (cards.length >= MAX_CARDS) {
      return;
    }
    const newCards = [...cards];
    newCards.splice(index + 1, 0, { question: '', answer: '' });
    setCards(newCards);
  }

  function handleCardBlur() {
    if (!hasUnsavedEdit) return;
    setHasUnsavedEdit(false);
    saveCards(cards);
  }


  function saveCards(cardList) {
    const completeCards = cardList.filter(
      (card) => card.question.trim() !== '' && card.answer.trim() !== ''
    );
    setSaveMessage('Saving...');
    saveQueue.current = saveQueue.current.then(async () => {
      try {
        await callServer(`/decks/${deckId}/cards`, 'POST', { cards: completeCards });
        setSavedCount(completeCards.length);
        setSaveMessage('All changes saved.');
      } catch (problem) {
        console.error(problem.message);
        setSaveMessage('Could not save your changes. Please try again.');
      }
    });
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
    return null;
  }

  return (
    <div className="deck-page">
      <PageHeader
        title="Make flashcards"
        name={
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
        afterName={
          !isEditingName && (
            <button
              type="button"
              className="pencil-button"
              aria-label="Rename deck"
              onClick={startEditingName}
            >
              <svg
                width="15"
                height="15"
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

      />

      <div className="notes-heading-row">
        <label htmlFor="notes-box">Paste your notes</label>
        <button type="button" onClick={handleGenerate} disabled={isGenerating}>
          {isGenerating ? 'Generating...' : generateFailed ? 'Try again' : 'Generate cards'}
        </button>
      </div>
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

      {generateError && <p>{generateError}</p>}

      {(
        <div>
          <div className="cards-heading-row">
            <h2>Cards</h2>
            <span className="page-badge">
              {cards.length} {cards.length === 1 ? 'card' : 'cards'}
            </span>
            {savedCount > 0 ? (
              <Link to={`/decks/${deckId}/review`} className="start-review-button">
                Start studying
              </Link>
            ) : (
              <span className="start-review-button start-review-disabled">
                Start studying
              </span>
            )}
          </div>
          {cards.map((card, index) => (
            <div className="card-item" key={index}>
              <div className="card-box">
                <span className="card-number">{index + 1}</span>
                <button
                  type="button"
                  className="delete-card-button"
                  aria-label={`Delete card ${index + 1}`}
                  onClick={() => handleDeleteCard(index)}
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
                    <path d="M3 6h18" />
                    <path d="M8 6V4h8v2" />
                    <path d="M19 6l-1 14H6L5 6" />
                    <path d="M10 11v6" />
                    <path d="M14 11v6" />
                  </svg>
                </button>
                <div className="card-fields">
                  <div className="card-field">
                    <textarea
                      rows="3"
                      aria-label="Question"
                      placeholder="Type the question"
                      value={card.question}
                      onChange={(event) => handleCardChange(index, 'question', event.target.value)}
                      onBlur={handleCardBlur}
                    />
                    <span className="card-field-label">Question</span>
                  </div>
                  <div className="card-field">
                    <textarea
                      rows="3"
                      aria-label="Answer"
                      placeholder="Type the answer"
                      value={card.answer}
                      onChange={(event) => handleCardChange(index, 'answer', event.target.value)}
                      onBlur={handleCardBlur}
                    />
                    <span className="card-field-label">Answer</span>
                  </div>
                </div>

                {(card.question.trim() === '') !== (card.answer.trim() === '') && (
                  <p className="card-hint">Fill in both sides to save this card.</p>
                )}
              </div>

              {index < cards.length - 1 && (
                <button
                  type="button"
                  className="insert-card-button"
                  aria-label={`Add a card after card ${index + 1}`}
                  onClick={() => handleInsertCard(index)}
                >
                  +
                </button>
              )}
            </div>
          ))}
          <div className="add-card-bar">
            <button
              type="button"
              className="add-card-button"
              onClick={handleAddCard}
              disabled={cards.length >= MAX_CARDS}
            >
              + Add a card
            </button>
            {saveMessage && <p className="save-status">{saveMessage}</p>}
          </div>
        </div>
      )}

    </div>
  );
}

export default DeckPage;