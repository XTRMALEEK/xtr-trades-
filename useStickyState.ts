import React, { useState } from 'react';

interface NewsCalendarProps {
  eventDates: string[]; // Array of YYYY-MM-DD strings
  onDayClick: (date: string) => void;
}

const NewsCalendar: React.FC<NewsCalendarProps> = ({ eventDates, onDayClick }) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  
  const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
  
  const startDate = new Date(startOfMonth);
  startDate.setDate(startDate.getDate() - startOfMonth.getDay());
  
  const endDate = new Date(endOfMonth);
  endDate.setDate(endDate.getDate() + (6 - endOfMonth.getDay()));

  const calendarDays = [];
  let date = new Date(startDate);
  
  const eventDateSet = new Set(eventDates);

  while (date <= endDate) {
    calendarDays.push(new Date(date));
    date.setDate(date.getDate() + 1);
  }
  
  const changeMonth = (offset: number) => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + offset, 1));
  };
  
  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <button onClick={() => changeMonth(-1)} className="px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600">&lt;</button>
        <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">
          {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
        </h3>
        <button onClick={() => changeMonth(1)} className="px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600">&gt;</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {daysOfWeek.map(day => (
          <div key={day} className="font-semibold text-gray-500 dark:text-gray-400 text-sm py-2">{day}</div>
        ))}
        {calendarDays.map((day, index) => {
          const dateKey = day.toISOString().split('T')[0];
          const hasEvent = eventDateSet.has(dateKey);
          const isCurrentMonth = day.getMonth() === currentDate.getMonth();
          const isToday = day.toDateString() === new Date().toDateString();

          return (
            <button
              key={index}
              disabled={!hasEvent}
              onClick={() => hasEvent && onDayClick(dateKey)}
              className={`
                h-10 w-10 sm:h-12 sm:w-12 mx-auto flex items-center justify-center rounded-full transition-colors text-sm
                ${!isCurrentMonth ? 'text-gray-400 dark:text-gray-600' : 'text-gray-700 dark:text-gray-300'}
                ${isToday ? 'font-bold ring-2 ring-accent-500' : ''}
                ${hasEvent 
                    ? 'bg-accent-100 dark:bg-accent-700/30 font-semibold text-accent-700 dark:text-accent-400 cursor-pointer hover:bg-accent-200 dark:hover:bg-accent-700/50' 
                    : 'bg-transparent'}
              `}
            >
              {day.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default NewsCalendar;
