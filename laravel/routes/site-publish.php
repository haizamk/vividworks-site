<?php

use App\Http\Controllers\SitePublishedHostController;
use Illuminate\Support\Facades\Route;

Route::get('/{path?}', SitePublishedHostController::class)
    ->where('path', '.*');