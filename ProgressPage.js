import React, { useState } from 'react';

const ProgressPage = () => {
  const [workouts, setWorkouts] = useState([]);
  const [formData, setFormData] = useState({
    exerciseType: '',
    weight: '',
    reps: '',
    sets: '',
    date: new Date().toISOString().split('T')[0]
  });

  const addWorkout = () => {
    if (!formData.exerciseType || !formData.weight || !formData.reps || !formData.sets) {
      alert('Please fill all fields');
      return;
    }

    const newWorkout = {
      id: Date.now(),
      ...formData,
      date: formData.date
    };

    setWorkouts([newWorkout, ...workouts]);
    
    // Reset form
    setFormData({
      exerciseType: '',
      weight: '',
      reps: '',
      sets: '',
      date: new Date().toISOString().split('T')[0]
    });
  };

  const calculateStats = () => {
    const totalVolume = workouts.reduce((total, workout) => {
      return total + (parseFloat(workout.weight) || 0) * (parseInt(workout.reps) || 0) * (parseInt(workout.sets) || 0);
    }, 0);

    const totalWorkouts = workouts.length;
    const maxWeight = workouts.reduce((max, workout) => {
      return Math.max(max, parseFloat(workout.weight) || 0);
    }, 0);

    return { totalVolume, totalWorkouts, maxWeight };
  };

  const stats = calculateStats();

  return (
    <div className="progress-container">
      <h1 className="section-title">TRACK YOUR PROGRESS</h1>

      <div className="progress-stats">
        <div className="stat-card">
          <div className="stat-value">{stats.totalWorkouts}</div>
          <div className="stat-label">Total Workouts</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.totalVolume.toFixed(0)}</div>
          <div className="stat-label">Total Volume (lbs)</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.maxWeight}</div>
          <div className="stat-label">Max Weight (lbs)</div>
        </div>
      </div>

      <div className="workout-form">
        <h3 style={{ marginBottom: '1.5rem', color: 'var(--primary)' }}>Log New Workout</h3>
        <div className="form-row">
          <div className="form-group">
            <label>Exercise Type</label>
            <select
              value={formData.exerciseType}
              onChange={(e) => setFormData({...formData, exerciseType: e.target.value})}
              className="form-input"
            >
              <option value="">Select exercise</option>
              <option value="Squat">Squat</option>
              <option value="Bench Press">Bench Press</option>
              <option value="Deadlift">Deadlift</option>
              <option value="Overhead Press">Overhead Press</option>
              <option value="Pull-ups">Pull-ups</option>
            </select>
          </div>
          <div className="form-group">
            <label>Date</label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({...formData, date: e.target.value})}
              className="form-input"
            />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Weight (lbs)</label>
            <input
              type="number"
              value={formData.weight}
              onChange={(e) => setFormData({...formData, weight: e.target.value})}
              placeholder="Weight in lbs"
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label>Reps</label>
            <input
              type="number"
              value={formData.reps}
              onChange={(e) => setFormData({...formData, reps: e.target.value})}
              placeholder="Number of reps"
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label>Sets</label>
            <input
              type="number"
              value={formData.sets}
              onChange={(e) => setFormData({...formData, sets: e.target.value})}
              placeholder="Number of sets"
              className="form-input"
            />
          </div>
        </div>
        <button className="btn btn-primary" onClick={addWorkout}>
          Add Workout
        </button>
      </div>

      <div className="workout-history">
        <h3 style={{ marginBottom: '1.5rem', color: 'var(--primary)' }}>Workout History</h3>
        {workouts.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#aaa' }}>No workouts logged yet. Start tracking your progress!</p>
        ) : (
          <div className="workout-list">
            {workouts.map((workout) => (
              <div key={workout.id} className="workout-card">
                <div className="workout-header">
                  <span className="workout-exercise">{workout.exerciseType}</span>
                  <span className="workout-date">{workout.date}</span>
                </div>
                <div className="workout-details">
                  <div className="detail-item">
                    <span className="detail-label">Weight:</span>
                    <span className="detail-value">{workout.weight} lbs</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Reps:</span>
                    <span className="detail-value">{workout.reps}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Sets:</span>
                    <span className="detail-value">{workout.sets}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Volume:</span>
                    <span className="detail-value">
                      {(workout.weight * workout.reps * workout.sets).toFixed(0)} lbs
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProgressPage;