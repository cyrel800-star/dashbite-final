<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class WelcomeNotification extends Notification
{
    use Queueable;

    /**
     * Dito natin sinasabi kay Laravel na magpadala ng 'mail' (email)
     * at 'database' (para sa bell icon sa web).
     */
    public function via(object $notifiable): array
    {
        return ['mail', 'database'];
    }

    /**
     * Ito ang function na hinahanap ng system para makagawa ng email.
     */
    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
                    ->subject('Welcome to DashBite! 🎉')
                    ->greeting('Hello ' . $notifiable->name . '!')
                    ->line('Your account has been successfully created.')
                    ->line('You can now order your favorite food and track deliveries in real-time.')
                    ->action('Start Ordering', env('FRONTEND_URL', 'http://localhost:5173'))
                    ->line('Thank you for choosing DashBite!');
    }

    /**
     * Ito naman ang data na ipapakita sa Notification Dropdown (Bell Icon).
     */
    public function toArray(object $notifiable): array
    {
        return [
            'title' => 'Welcome to DashBite! 🎉',
            'message' => 'Hi ' . $notifiable->name . '! Your account has been successfully created. Enjoy ordering!',
            'icon' => 'bell', // Pinalitan ko ng 'bell' para siguradong may icon na lalabas sa UI mo
        ];
    }
}