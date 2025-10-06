class MemoryGame {
    constructor() {
        this.board = document.getElementById('gameBoard');
        this.timerElement = document.getElementById('timer');
        this.movesElement = document.getElementById('moves');
        this.scoreElement = document.getElementById('score');
        this.gameOverModal = document.getElementById('gameOverModal');
        this.finalTimeElement = document.getElementById('finalTime');
        this.finalMovesElement = document.getElementById('finalMoves');
        this.finalScoreElement = document.getElementById('finalScore');
        this.leaderboardModal = document.getElementById('leaderboardModal');
        this.difficultySelect = document.getElementById('difficulty');
        this.playerNameInput = document.getElementById('playerNameInput');
        this.playerNameField = document.getElementById('playerName');
        this.saveScoreBtn = document.getElementById('saveScoreBtn');
        
        this.cards = [];
        this.flippedCards = [];
        this.matchedPairs = 0;
        this.moves = 0;
        this.startTime = null;
        this.timerInterval = null;
        this.gameActive = false;
        this.isProcessing = false; // Lock to prevent rapid clicking
        this.currentDifficulty = 'medium';
        this.timeLimit = null; // Time limit for current difficulty
        
        // Difficulty configurations
        this.difficulties = {
            easy: {
                gridSize: 4,
                symbols: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼'],
                timeLimit: null // No time limit for easy
            },
            medium: {
                gridSize: 4,
                symbols: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼'],
                timeLimit: null // No time limit for medium
            },
            hard: {
                gridSize: 6,
                symbols: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦'],
                timeLimit: 300 // 5 minutes for hard
            }
        };
        
        // Sound effects
        this.sounds = {
            flip: this.createSound(800, 0.1, 'sine'),
            match: this.createSound(1200, 0.2, 'sine'),
            win: this.createSound(1000, 0.3, 'triangle'),
            error: this.createSound(400, 0.1, 'sawtooth')
        };
        
        this.initializeGame();
        this.setupEventListeners();
    }
    
    initializeGame() {
        this.createCards();
        this.shuffleCards();
        this.renderBoard();
        this.resetStats();
        this.updateBoardSize();
    }
    
    createSound(frequency, duration, type) {
        return () => {
            try {
                const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);
                
                oscillator.frequency.value = frequency;
                oscillator.type = type;
                
                gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
                
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + duration);
            } catch (e) {
                // Silently fail if audio context is not available
            }
        };
    }
    
    updateBoardSize() {
        const difficulty = this.difficulties[this.currentDifficulty];
        this.board.className = `game-board ${this.currentDifficulty}`;
        this.timeLimit = difficulty.timeLimit;
    }
    
    createCards() {
        this.cards = [];
        const difficulty = this.difficulties[this.currentDifficulty];
        const totalPairs = (difficulty.gridSize * difficulty.gridSize) / 2;
        const symbolsToUse = difficulty.symbols.slice(0, totalPairs);
        
        // Create pairs of cards
        for (let i = 0; i < symbolsToUse.length; i++) {
            this.cards.push({
                id: i * 2,
                symbol: symbolsToUse[i],
                isFlipped: false,
                isMatched: false
            });
            this.cards.push({
                id: i * 2 + 1,
                symbol: symbolsToUse[i],
                isFlipped: false,
                isMatched: false
            });
        }
    }
    
    shuffleCards() {
        for (let i = this.cards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
        }
    }
    
    renderBoard() {
        this.board.innerHTML = '';
        this.cards.forEach((card, index) => {
            const cardElement = document.createElement('div');
            cardElement.className = 'card';
            cardElement.dataset.cardId = card.id;
            cardElement.dataset.index = index;
            
            cardElement.innerHTML = `
                <div class="card-face card-back">?</div>
                <div class="card-face card-front">${card.symbol}</div>
            `;
            
            cardElement.addEventListener('click', () => this.handleCardClick(index));
            this.board.appendChild(cardElement);
        });
    }
    
    handleCardClick(index) {
        // Prevent any clicks while processing (matching, flipping back, etc.)
        if (this.isProcessing) {
            return;
        }
        
        if (!this.gameActive) {
            this.startGame();
        }
        
        const card = this.cards[index];
        const cardElement = this.board.children[index];
        
        // Don't allow flipping if card is already flipped, matched, or if two cards are already flipped
        if (card.isFlipped || card.isMatched || this.flippedCards.length >= 2) {
            return;
        }
        
        this.flipCard(index);
        this.flippedCards.push({ index, card });
        this.sounds.flip(); // Play flip sound
        
        if (this.flippedCards.length === 2) {
            this.moves++;
            this.updateMoves();
            this.isProcessing = true; // Lock to prevent rapid clicking
            this.checkForMatch();
        }
    }
    
    flipCard(index) {
        const card = this.cards[index];
        const cardElement = this.board.children[index];
        
        card.isFlipped = true;
        cardElement.classList.add('flipping');
        
        // Add flipped class after animation starts
        setTimeout(() => {
            cardElement.classList.add('flipped');
            cardElement.classList.remove('flipping');
        }, 100);
    }
    
    checkForMatch() {
        const [first, second] = this.flippedCards;
        
        if (first.card.symbol === second.card.symbol) {
            // Match found
            this.cards[first.index].isMatched = true;
            this.cards[second.index].isMatched = true;
            
            this.board.children[first.index].classList.add('matched');
            this.board.children[second.index].classList.add('matched');
            
            this.matchedPairs++;
            this.updateScore();
            this.sounds.match(); // Play match sound
            
            // Check if game is complete
            const difficulty = this.difficulties[this.currentDifficulty];
            const totalPairs = (difficulty.gridSize * difficulty.gridSize) / 2;
            if (this.matchedPairs === totalPairs) {
                setTimeout(() => this.endGame(), 500);
            } else {
                // Release the lock after a short delay for matched cards
                setTimeout(() => {
                    this.isProcessing = false;
                }, 300);
            }
        } else {
            // No match, flip cards back after delay
            this.sounds.error(); // Play error sound
            setTimeout(() => {
                this.flipCardBack(first.index);
                this.flipCardBack(second.index);
                // Release the lock after cards are flipped back
                setTimeout(() => {
                    this.isProcessing = false;
                }, 800); // Wait for flip animation to complete
            }, 1000);
        }
        
        this.flippedCards = [];
    }
    
    flipCardBack(index) {
        const card = this.cards[index];
        const cardElement = this.board.children[index];
        
        card.isFlipped = false;
        cardElement.classList.add('flipping');
        cardElement.classList.remove('flipped');
        
        // Remove flipping class after animation completes
        setTimeout(() => {
            cardElement.classList.remove('flipping');
        }, 800);
    }
    
    startGame() {
        this.gameActive = true;
        this.startTime = Date.now();
        this.timerInterval = setInterval(() => this.updateTimer(), 1000);
    }
    
    endGame() {
        this.gameActive = false;
        clearInterval(this.timerInterval);
        
        // Calculate final score
        const finalScore = this.calculateScore();
        
        // Play win sound
        this.sounds.win();
        
        // Show game over modal
        this.finalTimeElement.textContent = this.timerElement.textContent;
        this.finalMovesElement.textContent = this.moves;
        this.finalScoreElement.textContent = finalScore;
        
        // Check if score qualifies for leaderboard
        if (this.isHighScore(finalScore)) {
            this.playerNameInput.style.display = 'block';
            this.saveScoreBtn.style.display = 'inline-block';
        } else {
            this.playerNameInput.style.display = 'none';
            this.saveScoreBtn.style.display = 'none';
        }
        
        this.gameOverModal.style.display = 'flex';
    }
    
    calculateScore() {
        const timeInSeconds = Math.floor((Date.now() - this.startTime) / 1000);
        const baseScore = 1000;
        const timeBonus = Math.max(0, 300 - timeInSeconds) * 2;
        const moveBonus = Math.max(0, 20 - this.moves) * 10;
        
        return baseScore + timeBonus + moveBonus;
    }
    
    updateTimer() {
        if (!this.startTime) return;
        
        const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
        const minutes = Math.floor(elapsed / 60);
        const seconds = elapsed % 60;
        
        this.timerElement.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    
    updateMoves() {
        this.movesElement.textContent = this.moves;
    }
    
    updateScore() {
        const currentScore = this.calculateScore();
        this.scoreElement.textContent = currentScore;
    }
    
    resetStats() {
        this.moves = 0;
        this.matchedPairs = 0;
        this.flippedCards = [];
        this.gameActive = false;
        this.startTime = null;
        this.isProcessing = false; // Reset processing lock
        
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        
        this.timerElement.textContent = '00:00';
        this.movesElement.textContent = '0';
        this.scoreElement.textContent = '0';
    }
    
    newGame() {
        this.resetStats();
        this.initializeGame();
        this.gameOverModal.style.display = 'none';
    }
    
    // Leaderboard functions
    isHighScore(score) {
        const leaderboard = this.getLeaderboard(this.currentDifficulty);
        return leaderboard.length < 5 || score > leaderboard[leaderboard.length - 1].score;
    }
    
    saveScore() {
        const playerName = this.playerNameField.value.trim() || 'Anonymous';
        const score = this.calculateScore();
        const time = this.timerElement.textContent;
        
        const newEntry = {
            name: playerName,
            score: score,
            time: time,
            date: new Date().toLocaleDateString()
        };
        
        const leaderboard = this.getLeaderboard(this.currentDifficulty);
        leaderboard.push(newEntry);
        leaderboard.sort((a, b) => b.score - a.score);
        leaderboard.splice(5); // Keep only top 5
        
        localStorage.setItem(`memoryGame_leaderboard_${this.currentDifficulty}`, JSON.stringify(leaderboard));
        
        // Hide input and show success
        this.playerNameInput.style.display = 'none';
        this.saveScoreBtn.style.display = 'none';
        alert(`Score saved! You're #${leaderboard.findIndex(entry => entry.name === playerName && entry.score === score) + 1} on the ${this.currentDifficulty} leaderboard!`);
    }
    
    getLeaderboard(difficulty) {
        const stored = localStorage.getItem(`memoryGame_leaderboard_${difficulty}`);
        return stored ? JSON.parse(stored) : [];
    }
    
    showLeaderboard() {
        this.leaderboardModal.style.display = 'flex';
        this.updateLeaderboardDisplay('medium'); // Default to medium
    }
    
    updateLeaderboardDisplay(difficulty) {
        const leaderboard = this.getLeaderboard(difficulty);
        const leaderboardList = document.getElementById('leaderboardList');
        
        if (leaderboard.length === 0) {
            leaderboardList.innerHTML = '<div class="leaderboard-empty">No scores yet. Be the first!</div>';
            return;
        }
        
        leaderboardList.innerHTML = leaderboard.map((entry, index) => `
            <div class="leaderboard-entry">
                <span class="leaderboard-rank">#${index + 1}</span>
                <span class="leaderboard-name">${entry.name}</span>
                <span class="leaderboard-score">${entry.score}</span>
                <span class="leaderboard-time">${entry.time}</span>
            </div>
        `).join('');
    }
    
    changeDifficulty() {
        this.currentDifficulty = this.difficultySelect.value;
        this.newGame();
    }
    
    setupEventListeners() {
        document.getElementById('newGameBtn').addEventListener('click', () => this.newGame());
        document.getElementById('resetBtn').addEventListener('click', () => this.newGame());
        document.getElementById('playAgainBtn').addEventListener('click', () => this.newGame());
        document.getElementById('leaderboardBtn').addEventListener('click', () => this.showLeaderboard());
        document.getElementById('closeLeaderboardBtn').addEventListener('click', () => {
            this.leaderboardModal.style.display = 'none';
        });
        document.getElementById('saveScoreBtn').addEventListener('click', () => this.saveScore());
        this.difficultySelect.addEventListener('change', () => this.changeDifficulty());
        
        // Close modals when clicking outside
        this.gameOverModal.addEventListener('click', (e) => {
            if (e.target === this.gameOverModal) {
                this.gameOverModal.style.display = 'none';
            }
        });
        
        this.leaderboardModal.addEventListener('click', (e) => {
            if (e.target === this.leaderboardModal) {
                this.leaderboardModal.style.display = 'none';
            }
        });
        
        // Leaderboard tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.updateLeaderboardDisplay(btn.dataset.difficulty);
            });
        });
        
        // Enter key for player name input
        this.playerNameField.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.saveScore();
            }
        });
    }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new MemoryGame();
});
