import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { callServer } from '../serverApi.js';
import './ReviewPage.css';
import PageHeader from './PageHeader.jsx';

function ReviewPage() {
    const { deckId } = useParams();
    const [deck, setDeck] = useState(null);
    const [cards, setCards] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [showAnswer, setShowAnswer] = useState(false);
    const [isFinished, setIsFinished] = useState(false);
    const [error, setError] = useState('');
    const [isEditing, setIsEditing] = useState(false);
    const [editMessage, setEditMessage] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [cardBeforeEdit, setCardBeforeEdit] = useState(null);

    useEffect(() => {
        async function loadDeck() {
            try {
                const loadedDeck = await callServer(`/decks/${deckId}`);
                setDeck(loadedDeck);
                setCards(loadedDeck.cards);
            } catch (problem) {
                setError(problem.message);
            }
        }
        loadDeck();
    }, [deckId]);

    function handleNext() {
        if (currentIndex === cards.length - 1) {
            setIsFinished(true);
            return;
        }
        setCurrentIndex(currentIndex + 1);
        setShowAnswer(false);
    }

    function handleRestart() {
        setCurrentIndex(0);
        setShowAnswer(false);
        setIsFinished(false);
    }

    function handlePrevious() {
        setCurrentIndex(currentIndex - 1);
        setShowAnswer(false);
    }

    function startEditing(event) {
        event.stopPropagation();
        setEditMessage('');
        setCardBeforeEdit(cards[currentIndex]);
        setIsEditing(true);
    }

    function cancelEditing() {
        setCards(
            cards.map((card, index) => {
                if (index === currentIndex) {
                    return cardBeforeEdit;
                }
                return card;
            })
        );
        setEditMessage('');
        setIsEditing(false);
    }

    function handleCardChange(field, newValue) {
        setCards(
            cards.map((card, index) => {
                if (index === currentIndex) {
                    return { ...card, [field]: newValue };
                }
                return card;
            })
        );
    }

    async function finishEditing() {
        const card = cards[currentIndex];

        if (card.question.trim() === '' || card.answer.trim() === '') {
            setEditMessage('Fill in both sides to save this card.');
            return;
        }

        setIsSaving(true);
        try {
            await callServer(`/decks/${deckId}/cards`, 'POST', { cards });
            setIsEditing(false);
        } catch (problem) {
            console.error(problem.message);
            setEditMessage('Could not save your changes. Please try again.');
        } finally {
            setIsSaving(false);
        }
    }

    if (error) {
        return <p>{error}</p>;
    }

    if (!deck) {
        return null;
    }

    if (cards.length === 0) {
        return (
            <div className="review-page">
                <PageHeader title="Review cards" name={deck.name} />
                <p>This deck has no cards yet. Go back and generate some first.</p>
            </div>
        );
    }

    if (isFinished) {
        return (
            <div className="review-page">
                <PageHeader title="Review cards" name={deck.name} />
                <div className="review-finished">

                    <div className="review-finished-check" aria-hidden="true">
                        <svg
                            width="32"
                            height="32"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M5 12l5 5 9-10" />
                        </svg>
                    </div>
                    <h2>You finished this deck</h2>

                    <p>You went through {cards.length} {cards.length === 1 ? 'card' : 'cards'}.</p>
                    <div className="review-finished-buttons">
                        <button type="button" onClick={handleRestart}>
                            Restart
                        </button>
                        <Link to={`/decks/${deckId}`} className="review-finished-link">
                            Back to deck
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    if (isEditing) {
        const editingCard = cards[currentIndex];

        return (
            <div className="review-page">
                <PageHeader title="Review cards" name={deck.name} />

                <div className="review-edit-card">
                    <label htmlFor="edit-question">Question</label>
                    <textarea
                        id="edit-question"
                        rows="3"
                        value={editingCard.question}
                        onChange={(event) => handleCardChange('question', event.target.value)}
                    />

                    <label htmlFor="edit-answer">Answer</label>
                    <textarea
                        id="edit-answer"
                        rows="3"
                        value={editingCard.answer}
                        onChange={(event) => handleCardChange('answer', event.target.value)}
                    />

                    {editMessage && <p className="review-edit-message">{editMessage}</p>}

                    <div className="review-edit-buttons">
                        <button type="button" onClick={finishEditing} disabled={isSaving}>
                            {isSaving ? 'Saving...' : 'Save'}
                        </button>
                        <button type="button" onClick={cancelEditing} disabled={isSaving}>
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const currentCard = cards[currentIndex];

    return (
        <div className="review-page">
            <PageHeader title="Review cards" name={deck.name} />

            <div
                className={showAnswer ? 'review-card is-flipped' : 'review-card'}
                onClick={() => setShowAnswer(!showAnswer)}
                onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setShowAnswer(!showAnswer);
                    }
                }}
                role="button"
                tabIndex={0}
            >
                <div className="review-card-inner">
                    <div className="review-face review-front">
                        <p className="review-label">Question</p>
                        <h2>{currentCard.question}</h2>
                        <p className="review-hint">
                        <span className="hint-click">Click</span>
                        <span className="hint-tap">Tap</span> the card to show the answer
                    </p>
                    </div>
                    <div className="review-face review-back">
                        <p className="review-label">Answer</p>
                        <p className="review-answer">{currentCard.answer}</p>
                        <p className="review-hint">
                        <span className="hint-click">Click</span>
                        <span className="hint-tap">Tap</span> the card to flip it back
                    </p>
                    </div>
                </div>
                <button
                    type="button"
                    className="review-edit-button"
                    aria-label="Edit this card"
                    onClick={startEditing}
                    onKeyDown={(event) => event.stopPropagation()}
                >
                    <svg
                        width="16"
                        height="16"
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
            </div>

            <div className="review-buttons">
                <button
                    type="button"
                    className="secondary-button arrow-button"
                    onClick={handlePrevious}
                    disabled={currentIndex === 0}
                    aria-label="Previous card"
                >
                    <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <path d="M19 12H5M12 5l-7 7 7 7" />
                    </svg>
                </button>
                <span className="review-count">
                    {currentIndex + 1} / {cards.length}
                </span>
                <button
                    type="button"
                    className="arrow-button"
                    onClick={handleNext}
                    aria-label="Next card"
                >
                    <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                </button>
            </div>
        </div>
    );
}

export default ReviewPage;