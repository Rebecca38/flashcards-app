import { useEffect, useState } from 'react';
import './SlowLoadingNotice.css';

function SlowLoadingNotice() {
    const [isSlow, setIsSlow] = useState(false);

    useEffect(() => {
        function showNotice() {
            setIsSlow(true);
        }

        function hideNotice() {
            setIsSlow(false);
        }

        window.addEventListener('server-slow', showNotice);
        window.addEventListener('server-answered', hideNotice);

        return () => {
            window.removeEventListener('server-slow', showNotice);
            window.removeEventListener('server-answered', hideNotice);
        };
    }, []);

    if (!isSlow) {
        return null;
    }

    return (
        <div className="slow-notice" role="status">
            <span className="slow-notice-spinner" aria-hidden="true"></span>
            Still loading, thanks for your patience
        </div>
    );
}

export default SlowLoadingNotice;