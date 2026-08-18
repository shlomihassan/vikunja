// Vikunja is a to-do list application to facilitate your life.
// Copyright 2018-present Vikunja and contributors. All rights reserved.
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU Affero General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU Affero General Public License for more details.
//
// You should have received a copy of the GNU Affero General Public License
// along with this program.  If not, see <https://www.gnu.org/licenses/>.

package models

import (
	"testing"

	"code.vikunja.io/api/pkg/db"
	"code.vikunja.io/api/pkg/license"
	"code.vikunja.io/api/pkg/user"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestProjectCanWritePseudoProject(t *testing.T) {
	db.LoadAndAssertFixtures(t)
	s := db.NewSession()
	defer s.Close()

	u := &user.User{ID: 1}

	t.Run("favorites", func(t *testing.T) {
		can, err := (&Project{ID: FavoritesPseudoProjectID}).CanWrite(s, u)
		require.NoError(t, err)
		assert.False(t, can)
	})

	// Saved filter 1 is owned by user 1, writing to its collection must still be denied instead of
	// failing with ErrProjectDoesNotExist.
	t.Run("saved filter owned by the user", func(t *testing.T) {
		can, err := (&Project{ID: getProjectIDFromSavedFilterID(1)}).CanWrite(s, u)
		require.NoError(t, err)
		assert.False(t, can)
	})

	t.Run("id 0", func(t *testing.T) {
		can, err := (&Project{ID: 0}).CanWrite(s, u)
		require.NoError(t, err)
		assert.False(t, can)
	})

	t.Run("owned project", func(t *testing.T) {
		can, err := (&Project{ID: 1}).CanWrite(s, u)
		require.NoError(t, err)
		assert.True(t, can)
	})

	t.Run("project without access", func(t *testing.T) {
		can, err := (&Project{ID: 20}).CanWrite(s, u)
		require.NoError(t, err)
		assert.False(t, can)
	})
}

func TestProjectCanWritePseudoProjectAsInstanceAdmin(t *testing.T) {
	db.LoadAndAssertFixtures(t)
	license.SetForTests([]license.Feature{license.FeatureAdminPanel})
	defer license.ResetForTests()
	s := db.NewSession()
	defer s.Close()

	_, err := s.ID(int64(2)).Cols("is_admin").Update(&user.User{IsAdmin: true})
	require.NoError(t, err)

	admin := &user.User{ID: 2, IsAdmin: true}

	t.Run("favorites", func(t *testing.T) {
		can, err := (&Project{ID: FavoritesPseudoProjectID}).CanWrite(s, admin)
		require.NoError(t, err)
		assert.False(t, can)
	})

	t.Run("saved filter", func(t *testing.T) {
		can, err := (&Project{ID: getProjectIDFromSavedFilterID(1)}).CanWrite(s, admin)
		require.NoError(t, err)
		assert.False(t, can)
	})
}

func TestIsPseudoProjectID(t *testing.T) {
	assert.True(t, IsPseudoProjectID(FavoritesPseudoProjectID))
	assert.True(t, IsPseudoProjectID(getProjectIDFromSavedFilterID(1)))
	assert.False(t, IsPseudoProjectID(0))
	assert.False(t, IsPseudoProjectID(1))
}
