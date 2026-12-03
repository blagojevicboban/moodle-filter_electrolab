@filter @filter_electrolab
Feature: Render embedded ElectroLab circuits on a page
  As a teacher
  In order to provide interactive circuit labs inside course content
  I need the ElectroLab filter to turn embedded blocks into live simulators

  Background:
    Given the following "courses" exist:
      | fullname | shortname |
      | Course 1 | C1        |
    And the following "activities" exist:
      | activity | name     | course | idnumber | content                                                                            |
      | page     | Ohm lab  | C1     | page1    | <div class="electrolab-embed" data-electrolab="1" data-preset="ohms_law"></div>     |
    And the "electrolab" filter is "on"

  @javascript
  Scenario: An ElectroLab preset renders on a page
    When I am on the "page1" "page activity" page logged in as admin
    Then ".electrolab-workspace" "css_element" should exist
    And ".electrolab-svg" "css_element" should exist
