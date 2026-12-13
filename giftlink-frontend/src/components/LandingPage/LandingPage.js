import React from 'react';
import { useNavigate } from 'react-router-dom';

function LandingPage() {
    const navigate = useNavigate();

    return (
        <div className="container py-5 text-center">
            <div className="row justify-content-center">
                <div className="col-md-8">
                    <h1 className="display-4 fw-bold mb-3">GiftLink</h1>
                    <p className="lead text-muted mb-4">
                        Share pre-loved items and discover useful gifts in your local community.
                    </p>
                    <button
                        type="button"
                        className="btn btn-primary btn-lg px-4"
                        onClick={() => navigate('/app')}
                    >
                        Get Started
                    </button>
                </div>
            </div>
        </div>
    );
}

export default LandingPage;
